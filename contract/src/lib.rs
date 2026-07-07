#![no_std]

//! OpinionChain — on-chain opinion polling.
//!
//! Anyone can create a topic (a question with 2+ options). Any authenticated
//! address can cast exactly one vote per topic. Vote tallies are public and
//! read straight from contract storage.

use soroban_sdk::{contract, contractimpl, contracttype, Address, Env, String, Vec};

// ---------------------------------------------------------------------------
// Storage layout
// ---------------------------------------------------------------------------
//
// We use a single enum, `DataKey`, to namespace every value we put in storage.
// Each enum variant becomes a distinct key. Soroban serializes the whole
// variant (name + any fields) into the actual on-chain key, so `Topic(0)` and
// `Topic(1)` are two different keys, and `Voted(0, addrA)` differs from
// `Voted(0, addrB)`.
//
//   DataKey::TopicCount            -> u32        (how many topics exist so far)
//   DataKey::Topic(topic_id)       -> Topic      (title, options, vote_counts)
//   DataKey::Voted(topic_id, addr) -> bool       (has this address voted here?)
//
// `TopicCount` lives in *instance* storage (one small value tied to the
// contract instance). Topics and vote records live in *persistent* storage
// because they grow unbounded and must outlive the instance's TTL cycle.

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    /// Auto-incrementing counter: also equals the id of the next new topic.
    TopicCount,
    /// One record per topic, keyed by its id.
    Topic(u32),
    /// One flag per (topic, voter) pair. Present + true => already voted.
    Voted(u32, Address),
}

/// Everything we store about a single topic.
///
/// `options[i]` is the human-readable label for choice `i`, and
/// `vote_counts[i]` is how many votes that choice has received. The two
/// vectors are always the same length, and we keep them in lock-step.
#[contracttype]
#[derive(Clone)]
pub struct Topic {
    pub title: String,
    pub options: Vec<String>,
    pub vote_counts: Vec<u32>,
}

// ---------------------------------------------------------------------------
// Error handling
// ---------------------------------------------------------------------------
//
// For a read/vote contract like this, panicking with a clear message is the
// idiomatic Soroban way to abort a transaction. Each `panic!` below rolls back
// all state changes, so a failed vote never partially applies.

#[contract]
pub struct OpinionChainContract;

#[contractimpl]
impl OpinionChainContract {
    /// Create a new topic with a title and a list of options.
    ///
    /// - Requires at least 2 options (a poll with fewer isn't a choice).
    /// - Assigns the next sequential `topic_id` from the on-chain counter.
    /// - Initializes `vote_counts` to all zeros, one slot per option.
    ///
    /// Returns the id of the topic just created.
    pub fn create_topic(env: Env, title: String, options: Vec<String>) -> u32 {
        // A poll needs a real choice — reject anything with fewer than 2 options.
        if options.len() < 2 {
            panic!("a topic must have at least 2 options");
        }

        // Read the current count (defaults to 0 the very first time). This value
        // doubles as the id for the topic we're about to create.
        let topic_id: u32 = env
            .storage()
            .instance()
            .get(&DataKey::TopicCount)
            .unwrap_or(0);

        // Build a vote_counts vector of zeros, exactly as long as `options`.
        let mut vote_counts = Vec::new(&env);
        for _ in 0..options.len() {
            vote_counts.push_back(0u32);
        }

        // Assemble and store the topic record under DataKey::Topic(topic_id).
        let topic = Topic {
            title,
            options,
            vote_counts,
        };
        env.storage()
            .persistent()
            .set(&DataKey::Topic(topic_id), &topic);

        // Bump the counter so the next topic gets a fresh id.
        env.storage()
            .instance()
            .set(&DataKey::TopicCount, &(topic_id + 1));

        topic_id
    }

    /// Cast one vote on `topic_id` for the choice at `option_index`.
    ///
    /// - The `voter` must authorize this call (proves they own the address).
    /// - The topic must exist and `option_index` must be a valid choice.
    /// - Each address may vote at most once per topic.
    pub fn vote(env: Env, topic_id: u32, option_index: u32, voter: Address) {
        // Require a signature from `voter`. Without this, anyone could vote on
        // anyone else's behalf.
        voter.require_auth();

        // Load the topic, or fail clearly if the id was never created.
        let mut topic: Topic = env
            .storage()
            .persistent()
            .get(&DataKey::Topic(topic_id))
            .unwrap_or_else(|| panic!("topic does not exist"));

        // Bounds-check the chosen option against this topic's option list.
        if option_index >= topic.options.len() {
            panic!("option_index out of range for this topic");
        }

        // Enforce one-vote-per-address using the per-(topic, voter) flag.
        let voted_key = DataKey::Voted(topic_id, voter.clone());
        if env.storage().persistent().has(&voted_key) {
            panic!("this address has already voted on this topic");
        }

        // Increment the tally for the chosen option. `get(i)` is safe here
        // because we already bounds-checked option_index above.
        let current = topic.vote_counts.get(option_index).unwrap();
        topic.vote_counts.set(option_index, current + 1);

        // Persist the updated tallies...
        env.storage()
            .persistent()
            .set(&DataKey::Topic(topic_id), &topic);

        // ...and record that this address has now voted, so they can't again.
        env.storage().persistent().set(&voted_key, &true);
    }

    /// Read-only: return just the vote tallies for a topic.
    ///
    /// `result[i]` is the number of votes for `options[i]`.
    pub fn get_results(env: Env, topic_id: u32) -> Vec<u32> {
        let topic: Topic = env
            .storage()
            .persistent()
            .get(&DataKey::Topic(topic_id))
            .unwrap_or_else(|| panic!("topic does not exist"));
        topic.vote_counts
    }

    /// Read-only: return everything about a topic in one call:
    /// `(title, options, vote_counts)` — handy for rendering a topic page.
    pub fn get_topic(env: Env, topic_id: u32) -> (String, Vec<String>, Vec<u32>) {
        let topic: Topic = env
            .storage()
            .persistent()
            .get(&DataKey::Topic(topic_id))
            .unwrap_or_else(|| panic!("topic does not exist"));
        (topic.title, topic.options, topic.vote_counts)
    }

    /// Read-only: how many topics have been created.
    ///
    /// Topic ids run from `0` to `get_topic_count() - 1`, so the frontend can
    /// use this to list or paginate every topic.
    pub fn get_topic_count(env: Env) -> u32 {
        env.storage()
            .instance()
            .get(&DataKey::TopicCount)
            .unwrap_or(0)
    }
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

#[cfg(test)]
mod test {
    use super::*;
    use soroban_sdk::{
        testutils::Address as _,
        vec, Address, Env, String,
    };

    /// Helper: register the contract and return a client plus the env.
    fn setup<'a>() -> (Env, OpinionChainContractClient<'a>) {
        let env = Env::default();
        let contract_id = env.register(OpinionChainContract, ());
        let client = OpinionChainContractClient::new(&env, &contract_id);
        (env, client)
    }

    /// Creating a topic returns id 0, bumps the count, and stores the data.
    #[test]
    fn create_topic_works() {
        let (env, client) = setup();

        let title = String::from_str(&env, "Best language?");
        let options = vec![
            &env,
            String::from_str(&env, "Rust"),
            String::from_str(&env, "Go"),
            String::from_str(&env, "TypeScript"),
        ];

        let topic_id = client.create_topic(&title, &options);
        assert_eq!(topic_id, 0, "first topic should get id 0");
        assert_eq!(client.get_topic_count(), 1);

        // Fresh topic starts with all-zero tallies, one per option.
        let results = client.get_results(&topic_id);
        assert_eq!(results, vec![&env, 0, 0, 0]);

        // A second topic should get the next id.
        let second = client.create_topic(&title, &options);
        assert_eq!(second, 1);
        assert_eq!(client.get_topic_count(), 2);
    }

    /// Creating a topic with fewer than 2 options must fail.
    #[test]
    #[should_panic(expected = "at least 2 options")]
    fn create_topic_rejects_too_few_options() {
        let (env, client) = setup();
        let title = String::from_str(&env, "One choice");
        let options = vec![&env, String::from_str(&env, "Only")];
        client.create_topic(&title, &options);
    }

    /// A single valid vote increments the right tally and nothing else.
    #[test]
    fn vote_once_succeeds() {
        let (env, client) = setup();
        // Auto-approve any require_auth() calls in this test.
        env.mock_all_auths();

        let title = String::from_str(&env, "Best language?");
        let options = vec![
            &env,
            String::from_str(&env, "Rust"),
            String::from_str(&env, "Go"),
        ];
        let topic_id = client.create_topic(&title, &options);

        let voter = Address::generate(&env);
        client.vote(&topic_id, &0, &voter); // vote for "Rust"

        // Only option 0's tally should have moved.
        assert_eq!(client.get_results(&topic_id), vec![&env, 1, 0]);

        // get_topic should reflect the same state in one call.
        let (t, opts, counts) = client.get_topic(&topic_id);
        assert_eq!(t, title);
        assert_eq!(opts, options);
        assert_eq!(counts, vec![&env, 1, 0]);
    }

    /// The same address voting twice on one topic must fail the second time.
    #[test]
    #[should_panic(expected = "already voted")]
    fn vote_twice_same_address_fails() {
        let (env, client) = setup();
        env.mock_all_auths();

        let title = String::from_str(&env, "Best language?");
        let options = vec![
            &env,
            String::from_str(&env, "Rust"),
            String::from_str(&env, "Go"),
        ];
        let topic_id = client.create_topic(&title, &options);

        let voter = Address::generate(&env);
        client.vote(&topic_id, &0, &voter); // first vote: ok
        client.vote(&topic_id, &1, &voter); // second vote: must panic
    }

    /// Voting with an out-of-range option_index must fail.
    #[test]
    #[should_panic(expected = "out of range")]
    fn vote_invalid_option_fails() {
        let (env, client) = setup();
        env.mock_all_auths();

        let title = String::from_str(&env, "Best language?");
        let options = vec![
            &env,
            String::from_str(&env, "Rust"),
            String::from_str(&env, "Go"),
        ];
        let topic_id = client.create_topic(&title, &options);

        let voter = Address::generate(&env);
        // Valid indices are 0 and 1; index 2 does not exist.
        client.vote(&topic_id, &2, &voter);
    }

    /// Votes from different addresses accumulate and read back correctly.
    #[test]
    fn results_accumulate_across_voters() {
        let (env, client) = setup();
        env.mock_all_auths();

        let title = String::from_str(&env, "Best language?");
        let options = vec![
            &env,
            String::from_str(&env, "Rust"),
            String::from_str(&env, "Go"),
            String::from_str(&env, "TypeScript"),
        ];
        let topic_id = client.create_topic(&title, &options);

        // Three different addresses vote: Rust, Rust, TypeScript.
        let a = Address::generate(&env);
        let b = Address::generate(&env);
        let c = Address::generate(&env);
        client.vote(&topic_id, &0, &a);
        client.vote(&topic_id, &0, &b);
        client.vote(&topic_id, &2, &c);

        assert_eq!(client.get_results(&topic_id), vec![&env, 2, 0, 1]);
    }

    /// Reading a topic that was never created must fail clearly.
    #[test]
    #[should_panic(expected = "topic does not exist")]
    fn get_results_missing_topic_fails() {
        let (_env, client) = setup();
        client.get_results(&999);
    }
}
