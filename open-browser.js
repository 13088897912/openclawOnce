const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');

// ================= 配置区域 =================
const TARGET_PORT = 18789;
const BASE_URL = `http://127.0.0.1:${TARGET_PORT}`;
const CONFIG_FILE = path.join(__dirname, '..', 'openclaw.json'); // 假设配置文件在上一级

const POLL_INTERVAL = 3000; // 3秒轮询一次
const MAX_WAIT_TIME = 60000; // 最多等60秒
// ===========================================

console.log('🦀 OpenClaw 一键启动器');
console.log('----------------------------------------');

// 1. 读取 Token (用于后续打开浏览器)
let token = null;
if (fs.existsSync(CONFIG_FILE)) {
    try {
        const config = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8'));
        token = config.token || config.gateway?.auth?.token || config.credentials?.token;
        if (token) console.log('✅ 已读取 Token');
    } catch (e) {
        console.warn('⚠️ 读取 Token 失败');
    }
}

// 2. 启动 OpenClaw Gateway 进程
console.log(`🚀 正在启动 OpenClaw Gateway (端口 ${TARGET_PORT})...`);
console.log('(以下来自 Gateway 的日志):');

// 使用 spawn 启动子进程，以便捕获输出
// 注意：确保 openclaw 已经全局安装 (npm install -g openclaw)
let gwProcess;
const args = ['gateway', '--port', TARGET_PORT.toString()];

if (process.platform === 'win32') {
    // Windows: 显式调用 cmd.exe /c 来运行命令，避免 shell: true 的警告
    gwProcess = spawn('cmd.exe', ['/c', 'openclaw', ...args], {
        stdio: 'inherit'
    });
} else {
    // Mac/Linux: 直接运行命令，不需要 shell
    gwProcess = spawn('openclaw', args, {
        stdio: 'inherit'
    });
}

gwProcess.on('error', (err) => {
    console.error(`\n❌ 启动失败: 无法执行 'openclaw' 命令。`);
    console.error(`💡 原因: ${err.message}`);
    console.log(`\n👉 请确保已全局安装 OpenClaw:`);
    console.log(`   npm install -g openclaw`);
    process.exit(1);
});

gwProcess.on('close', (code) => {
    if (code !== 0 && code !== null) {
        console.error(`\n❌ Gateway 进程异常退出，代码: ${code}`);
        process.exit(1);
    }
});

// 3. 轮询检测函数
function checkPort() {
    return new Promise((resolve) => {
        const req = http.get(BASE_URL, { timeout: 2000 }, (res) => {
            resolve(true); // 只要通了就返回 true
        });
        req.on('error', () => resolve(false));
        req.on('timeout', () => {
            req.destroy();
            resolve(false);
        });
    });
}

// 4. 打开浏览器
function openBrowser() {
    const url = token ? `${BASE_URL}/?token=${encodeURIComponent(token)}` : BASE_URL;
    console.log(`\n✅ 服务已就绪!`);
    console.log(`🚀 正在打开浏览器: ${url}`);
    
    let cmd;
    if (process.platform === 'win32') cmd = `start "" "${url}"`;
    else if (process.platform === 'darwin') cmd = `open "${url}"`;
    else cmd = `xdg-open "${url}"`;

    require('child_process').exec(cmd, (err) => {
        if (err) console.error(`打开浏览器失败: ${err.message}`);
        // 任务完成，但保持 Gateway 进程运行，所以这里不退出 process
        // 如果希望脚本结束后关闭 Gateway，可以在这里添加 gwProcess.kill()
    });
}

// 5. 开始轮询
async function startPolling() {
    const startTime = Date.now();
    let attempts = 0;

    const timer = setInterval(async () => {
        const elapsed = Date.now() - startTime;
        
        if (elapsed >= MAX_WAIT_TIME) {
            clearInterval(timer);
            console.error(`\n❌ 超时: 等待 ${MAX_WAIT_TIME/1000}秒后服务仍未启动。`);
            console.error(`💡 请检查上方的 Gateway 日志是否有报错。`);
            // 注意：这里不杀死 Gateway 进程，让用户自己排查
            return;
        }

        attempts++;
        const isUp = await checkPort();

        if (isUp) {
            clearInterval(timer);
            openBrowser();
        } else {
            // 简单显示进度，避免刷屏
            if (attempts % 5 === 0 || attempts === 1) {
                console.log(`⏳ 等待服务启动... (${Math.ceil((MAX_WAIT_TIME - elapsed)/1000)}s)`);
            }
        }
    }, POLL_INTERVAL);
}

// 给 Gateway 一点时间初始化，然后开始检测
setTimeout(startPolling, 2000);