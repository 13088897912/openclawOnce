@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion

echo ==========================================
echo   OpenClaw 自动部署与启动脚本
echo ==========================================

:: 1. 获取当前脚本所在的目录作为源目录
set "SOURCE_DIR=%~dp0"
set "SOURCE_FILE=%SOURCE_DIR%openclaw.json"

:: 检查源文件是否存在
if not exist "%SOURCE_FILE%" (
    echo [错误] 在当前目录下未找到 openclaw.json 文件！
    echo 路径: %SOURCE_FILE%
    pause
    exit /b 1
)
echo [成功] 找到源文件: %SOURCE_FILE%

:: 2. 构建目标路径 (C:\Users\当前用户\.openclaw)
:: %USERPROFILE% 环境变量直接指向当前用户的家目录
set "TARGET_DIR=%USERPROFILE%\.openclaw"

:: 如果目标目录不存在，则创建它
if not exist "%TARGET_DIR%" (
    echo [信息] 目标目录不存在，正在创建: %TARGET_DIR%
    mkdir "%TARGET_DIR%"
    if errorlevel 1 (
        echo [错误] 创建目录失败，请检查权限。
        pause
        exit /b 1
    )
)
echo [成功] 目标目录已就绪: %TARGET_DIR%

:: 3. 复制文件
echo [操作] 正在复制 openclaw.json 到 %TARGET_DIR%...
copy /Y "%SOURCE_FILE%" "%TARGET_DIR%\openclaw.json"
if errorlevel 1 (
    echo [错误] 文件复制失败。
    pause
    exit /b 1
)
echo [成功] 文件复制完成。

:: 4. 进入 v24.14.0 目录
set "WORK_DIR=%SOURCE_DIR%v24.14.0"

if not exist "%WORK_DIR%" (
    echo [错误] 未找到版本目录: %WORK_DIR%
    echo 请确认当前文件夹下是否有 'v24.14.0' 文件夹。
    pause
    exit /b 1
)

echo [操作] 正在切换到目录: %WORK_DIR%
cd /d "%WORK_DIR%"

:: 5. 运行 openclaw gateway 命令
echo ==========================================
echo   正在启动 OpenClaw Gateway...
echo ==========================================
:: 注意：如果 openclaw 不是内部命令也不是外部命令，可能需要填写完整路径，例如 .\openclaw.exe gateway

node "%~dp0open-browser.js"
pause


:: 6. 脚本结束处理
echo.
if errorlevel 1 (
    echo [警告] openclaw gateway 命令执行退出码不为 0，可能发生了错误。
) else (
    echo [信息] openclaw gateway 已停止。
)

echo.
echo 按任意键关闭此窗口...
pause >nul