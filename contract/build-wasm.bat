@echo off
REM Build the OpinionChain contract to WASM inside the VS Developer environment.
REM Needed on Windows/Git-Bash so the real MSVC link.exe is used for host
REM proc-macro compilation (coreutils link.exe otherwise shadows it).
call "C:\Program Files\Microsoft Visual Studio\2022\Community\VC\Auxiliary\Build\vcvars64.bat" >nul 2>&1
cd /d "%~dp0"
cargo build --release --target wasm32-unknown-unknown || exit /b 1
echo BUILD_OK
cargo test || exit /b 1
echo TEST_OK
