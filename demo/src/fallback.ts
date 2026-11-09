import { getLanguage } from "./language";

// Kept separate from React and the sample library so narrow screens stay lightweight.
export const fallbackCopy: Readonly<Record<string, readonly [string, string]>> = {
  title: ["在线体验素刀 — 素材浏览、智能搜索与分镜预览", "Try ClipKnife — Browse media, search scenes and preview shots"],
  description: ["直接在官网体验素刀的素材工作流：浏览示例素材库，用画面描述搜索图片与视频分镜，观看分镜动态演示，再把素材添加到分组。演示采用示例数据，不读取本机文件。完整功能请下载 Windows 桌面版。", "Try the ClipKnife workflow: browse sample media, search images and video shots, preview motion demos and organize groups. The demo uses sample data and does not access local files. Download the Windows desktop app for full functionality."],
  social: ["直接在官网浏览示例素材、搜索画面、预览分镜并整理分组。", "Browse sample media, search scenes, preview shots and organize groups right on the website."],
  brand: ["素刀", "ClipKnife"],
  eyebrow: ["交互体验 · 示例数据", "Interactive demo · Sample data"],
  heading: ["先试着，找回一帧灵感。", "Find a frame of inspiration."],
  intro: ["浏览素材、搜索画面、查看分镜，再把喜欢的素材放进分组。", "Browse media, search scenes, preview shots and group your favorites."],
  preview: ["素刀交互演示的素材库总览，包含类型筛选、目录树和照片网格", "ClipKnife demo library with media filters, folders and a photo grid"],
  mobile: ["请在电脑上打开此页，体验完整操作。", "Open this page on a computer to try the full demo."],
  loading: ["正在准备演示…", "Preparing the demo…"],
  failed: ["演示暂未加载成功，请重试。", "The demo could not load. Please try again."],
  retry: ["重新加载演示", "Reload demo"],
  download: ["下载 Windows 版", "Download for Windows"],
  note: ["示例素材与动态演示 · 不读取本机文件", "Sample media and motion demos · No local file access"],
};

export function updateFallback(failed: boolean) {
  const language = getLanguage() === "en" ? 1 : 0;
  document.querySelectorAll<HTMLElement>("[data-demo-copy]").forEach(node => {
    const key = node.dataset.demoCopy;
    const copy = key ? fallbackCopy[key === "loading" && failed ? "failed" : key]?.[language] : undefined;
    if (!copy) return;
    if (node.tagName === "META") node.setAttribute("content", copy);
    else if (node.tagName === "IMG") node.setAttribute("alt", copy);
    else node.textContent = copy;
  });
}
