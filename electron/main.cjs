const { app, BrowserWindow, dialog, shell } = require("electron");
const { spawn } = require("node:child_process");
const path = require("node:path");
const fs = require("node:fs");

let mainWindow;
let serverProcess;
const port = 3210;

function getServerDirectory() {
  if (app.isPackaged) return path.join(process.resourcesPath, "standalone");
  return path.join(app.getAppPath(), ".next", "standalone");
}

function waitForServer(url, attempts = 60) {
  return new Promise((resolve, reject) => {
    const check = async () => {
      if (attempts <= 0) return reject(new Error("웹 서버가 시작되지 않았습니다."));
      try {
        const response = await fetch(url);
        if (response.ok) return resolve();
      } catch {}
      attempts -= 1;
      setTimeout(check, 500);
    };
    check();
  });
}

function startServer() {
  const serverDir = getServerDirectory();
  const serverFile = path.join(serverDir, "server.js");
  const dataDir = path.join(app.getPath("userData"), "data");
  fs.mkdirSync(dataDir, { recursive: true });

  if (!fs.existsSync(serverFile)) {
    dialog.showErrorBox("실행 오류", "빌드된 서버 파일을 찾을 수 없습니다. 먼저 npm run dist:x64 를 실행하세요.");
    app.quit();
    return;
  }

  const env = {
    ...process.env,
    PORT: String(port),
    HOSTNAME: "127.0.0.1",
    CARE_DB_DIR: dataDir,
  };

  if (process.env.ELECTRON_START_URL) {
    return;
  }

  serverProcess = spawn(process.execPath, [serverFile], {
    cwd: serverDir,
    env,
    stdio: "ignore",
  });

  serverProcess.on("exit", (code) => {
    if (code && mainWindow && !mainWindow.isDestroyed()) {
      dialog.showErrorBox("실행 종료", `웹 서버가 종료되었습니다. (코드: ${code})`);
    }
  });
}

async function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 980,
    minHeight: 700,
    title: "돌봄파트너 간병관리",
    autoHideMenuBar: true,
    webPreferences: { nodeIntegration: false, contextIsolation: true },
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  const url = process.env.ELECTRON_START_URL || `http://127.0.0.1:${port}`;
  if (!process.env.ELECTRON_START_URL) await waitForServer(url);
  await mainWindow.loadURL(url);
}

app.whenReady().then(async () => {
  startServer();
  try { await createWindow(); } catch (error) {
    dialog.showErrorBox("실행 오류", error instanceof Error ? error.message : "프로그램을 열 수 없습니다.");
  }
});

app.on("window-all-closed", () => app.quit());
app.on("before-quit", () => {
  if (serverProcess && !serverProcess.killed) serverProcess.kill();
});
