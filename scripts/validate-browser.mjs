#!/usr/bin/env node
import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";

const chromePath = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const baseUrl = process.env.VALIDATION_URL ?? "http://127.0.0.1:4173/";
const chrome = spawn(
  chromePath,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--remote-debugging-port=0",
    "--user-data-dir=" + path.join(process.env.TEMP, `codex-ai-law-${process.pid}`),
    "about:blank",
  ],
  { stdio: ["ignore", "ignore", "pipe"] },
);

const webSocketUrl = await new Promise((resolve, reject) => {
  let output = "";
  const timeout = setTimeout(() => reject(new Error("Chrome 디버깅 연결 시간이 초과됐습니다.")), 10000);

  chrome.stderr.setEncoding("utf8");
  chrome.stderr.on("data", (chunk) => {
    output += chunk;
    const match = output.match(/DevTools listening on (ws:\/\/[^\s]+)/);
    if (match) {
      clearTimeout(timeout);
      resolve(match[1]);
    }
  });
  chrome.once("exit", (code) => reject(new Error(`Chrome이 조기 종료됐습니다. (${code})`)));
});

const socket = new WebSocket(webSocketUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

let nextId = 0;
const pending = new Map();

socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (!message.id || !pending.has(message.id)) return;
  const { resolve, reject } = pending.get(message.id);
  pending.delete(message.id);
  if (message.error) reject(new Error(message.error.message));
  else resolve(message.result);
});

function send(method, params = {}, sessionId) {
  const id = ++nextId;
  const message = { id, method, params };
  if (sessionId) message.sessionId = sessionId;

  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    socket.send(JSON.stringify(message));
  });
}

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function evaluate(expression, sessionId) {
  const response = await send(
    "Runtime.evaluate",
    { expression, returnByValue: true, awaitPromise: true },
    sessionId,
  );
  return response.result.value;
}

async function capture(sessionId, filename) {
  const { data } = await send(
    "Page.captureScreenshot",
    { format: "png", captureBeyondViewport: false, fromSurface: true },
    sessionId,
  );
  await writeFile(path.resolve(filename), Buffer.from(data, "base64"));
}

try {
  const { targetId } = await send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Page.enable", {}, sessionId);
  await send("Runtime.enable", {}, sessionId);

  await send(
    "Emulation.setDeviceMetricsOverride",
    {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
      screenWidth: 390,
      screenHeight: 844,
    },
    sessionId,
  );
  await send("Page.navigate", { url: baseUrl }, sessionId);
  await delay(2200);
  await evaluate(`document.querySelector("#card-news").scrollIntoView()`, sessionId);
  await delay(900);
  const mobileMetrics = await evaluate(
    `({
      viewport: window.innerWidth,
      documentWidth: document.documentElement.scrollWidth,
      imageCount: document.querySelectorAll(".news-card img").length,
      imagesLoaded: [...document.querySelectorAll(".news-card img")].every(
        (image) => image.complete && image.naturalWidth > 0
      )
    })`,
    sessionId,
  );
  await evaluate(`window.scrollTo(0, 0)`, sessionId);
  await delay(200);
  await capture(sessionId, "검증_모바일.png");

  const searchUrl = new URL(baseUrl);
  searchUrl.searchParams.set("q", "고영향");
  await send(
    "Emulation.setDeviceMetricsOverride",
    {
      width: 1440,
      height: 1200,
      deviceScaleFactor: 1,
      mobile: false,
      screenWidth: 1440,
      screenHeight: 1200,
    },
    sessionId,
  );
  await send("Page.navigate", { url: searchUrl.href }, sessionId);
  await delay(2200);
  await evaluate(`document.querySelector("#search").scrollIntoView()`, sessionId);
  await delay(300);
  const resultText = await evaluate(
    `document.querySelector(".result-heading p")?.innerText ?? ""`,
    sessionId,
  );
  const renderedCards = await evaluate(
    `document.querySelectorAll(".article-card").length`,
    sessionId,
  );
  await capture(sessionId, "검증_검색결과.png");

  if (mobileMetrics.documentWidth > mobileMetrics.viewport) {
    throw new Error(
      `모바일 가로 넘침: ${mobileMetrics.documentWidth}px > ${mobileMetrics.viewport}px`,
    );
  }
  if (mobileMetrics.imageCount !== 5 || !mobileMetrics.imagesLoaded) {
    throw new Error("카드뉴스 이미지 5장을 모두 불러오지 못했습니다.");
  }
  if (!/^결과\s+\d+건$/.test(resultText) || renderedCards < 1) {
    throw new Error(`검색 결과 렌더링 오류: "${resultText}", 카드 ${renderedCards}개`);
  }

  console.log(
    `모바일 ${mobileMetrics.viewport}px: 가로 넘침 없음, 카드뉴스 ${mobileMetrics.imageCount}장 로드`,
  );
  console.log(`검색 "${searchUrl.searchParams.get("q")}": ${resultText}, 카드 ${renderedCards}개`);
} finally {
  await send("Browser.close").catch(() => {});
  socket.close();
}
