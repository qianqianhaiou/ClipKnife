$ErrorActionPreference = 'Stop'

function Assert-FileExists {
  param([string]$Path)
  if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) {
    throw "Expected file to exist: $Path"
  }
}

function Assert-TextContains {
  param(
    [string]$Path,
    [string]$Expected
  )
  $content = Get-Content -Raw -Encoding UTF8 -LiteralPath $Path
  if (-not $content.Contains($Expected)) {
    throw "Expected '$Path' to contain '$Expected'"
  }
}

$requiredFiles = @(
  'docs/index.html',
  'docs/compare/index.html',
  'docs/content/compare/index.md',
  'locales/en/content/compare/index.md',
  'docs/blog/multi-drive-video-library/index.html',
  'docs/content/blog/multi-drive-video-library.md',
  'locales/en/content/blog/multi-drive-video-library.md',
  'docs/blog/find-person-in-videos/index.html',
  'docs/content/blog/find-person-in-videos.md',
  'locales/en/content/blog/find-person-in-videos.md',
  'docs/compare/eagle/index.html',
  'docs/compare/billfish/index.html',
  'docs/compare/seek/index.html',
  'docs/compare/focus/index.html',
  'docs/compare/clipseek/index.html',
  'docs/compare/clipcatalog/index.html',
  'docs/assets/compare.css',
  'docs/assets/compare.js',
  'docs/assets/home-i18n.js',
  'docs/assets/compare/icons.svg',
  'docs/assets/compare/NOTICE.txt',
  'docs/assets/compare/sources.json',
  'docs/assets/compare/coastal-voice.mp3',
  'docs/content/manual.md',
  'docs/content/faq.md',
  'docs/content/scenes/search-broll-footage.md',
  'locales/en/content/scenes/search-broll-footage.md',
  'docs/scenes/search-broll-footage/index.html',
  'docs/content/scenes/aerial-footage.md',
  'locales/en/content/scenes/aerial-footage.md',
  'docs/scenes/aerial-footage/index.html',
  'docs/content/changelog/v1.0.1.md',
  'docs/content/changelog/v2.0.0.md',
  'docs/content/changelog/v2.0.1.md',
  'docs/content/changelog/v2.1.0.md',
  'docs/content/changelog/v2.2.0.md',
  'docs/content/changelog/v2.2.1.md',
  'docs/content/changelog/v2.3.0.md',
  'docs/content/changelog/v2.4.0.md',
  'docs/content/changelog/v2.4.4.md',
  'docs/content/changelog/v2.5.0.md',
  'docs/content/changelog/v2.6.0.md',
  'docs/content/changelog/v2.7.0.md',
  'docs/content/changelog/v2.8.6.md',
  'docs/content/changelog/v2.8.8.md',
  'docs/content/changelog/v2.8.10.md',
  'docs/content/changelog/v2.9.0.md',
  'docs/content/changelog/v2.10.0.md',
  'locales/en/content/changelog/v2.10.0.md',
  'docs/content/changelog/v2.10.2.md',
  'locales/en/content/changelog/v2.10.2.md',
  'docs/content/changelog/v2.11.0.md',
  'locales/en/content/changelog/v2.11.0.md',
  'docs/content/changelog/v2.12.0.md',
  'locales/en/content/changelog/v2.12.0.md',
  'docs/content/changelog/v2.12.2.md',
  'locales/en/content/changelog/v2.12.2.md',
  'docs/content/changelog/v2.12.4.md',
  'locales/en/content/changelog/v2.12.4.md',
  'docs/content/changelog/v2.12.6.md',
  'locales/en/content/changelog/v2.12.6.md',
  'docs/content/changelog/v2.12.8.md',
  'locales/en/content/changelog/v2.12.8.md',
  'docs/content/changelog/v2.12.10.md',
  'locales/en/content/changelog/v2.12.10.md',
  'docs/content/changelog/v2.12.12.md',
  'locales/en/content/changelog/v2.12.12.md',
  'docs/manual/index.html',
  'docs/faq/index.html',
  'docs/changelog/index.html',
  'docs/changelog/v1.0.1/index.html',
  'docs/changelog/v2.0.0/index.html',
  'docs/changelog/v2.0.1/index.html',
  'docs/changelog/v2.1.0/index.html',
  'docs/changelog/v2.2.0/index.html',
  'docs/changelog/v2.2.1/index.html',
  'docs/changelog/v2.3.0/index.html',
  'docs/changelog/v2.4.0/index.html',
  'docs/changelog/v2.4.4/index.html',
  'docs/changelog/v2.5.0/index.html',
  'docs/changelog/v2.6.0/index.html',
  'docs/changelog/v2.7.0/index.html',
  'docs/changelog/v2.8.6/index.html',
  'docs/changelog/v2.8.8/index.html',
  'docs/changelog/v2.8.10/index.html',
  'docs/changelog/v2.9.0/index.html',
  'docs/changelog/v2.10.0/index.html',
  'docs/changelog/v2.10.2/index.html',
  'docs/changelog/v2.11.0/index.html',
  'docs/changelog/v2.12.0/index.html',
  'docs/changelog/v2.12.2/index.html',
  'docs/changelog/v2.12.4/index.html',
  'docs/changelog/v2.12.6/index.html',
  'docs/changelog/v2.12.8/index.html',
  'docs/changelog/v2.12.10/index.html',
  'docs/changelog/v2.12.12/index.html',
  'docs/assets/docs.js',
  'manual/website-assets.md'
)

foreach ($file in $requiredFiles) {
  Assert-FileExists $file
}

$manualTitle = '# ' + [string]([char]0x7D20) + [string]([char]0x5200) + [string]([char]0x4F7F) + [string]([char]0x7528) + [string]([char]0x624B) + [string]([char]0x518C)
$faqTitle = '# ' + [string]([char]0x7D20) + [string]([char]0x5200) + ' ' + [string]([char]0x5E38) + [string]([char]0x89C1) + [string]([char]0x95EE) + [string]([char]0x9898)
$memoryRequirement = [string]([char]0x8FD0) + [string]([char]0x884C) + [string]([char]0x5185) + [string]([char]0x5B58) + [string]([char]0xFF1A) + '16GB ' + [string]([char]0x53CA) + [string]([char]0x4EE5) + [string]([char]0x4E0A)
$minimumMemoryRequirement = [string]([char]0x8FD0) + [string]([char]0x884C) + [string]([char]0x5185) + [string]([char]0x5B58) + [string]([char]0x81F3) + [string]([char]0x5C11) + [string]([char]0x9700) + [string]([char]0x8981) + ' 16GB'
$gpuRequirement = [string]([char]0x663E) + [string]([char]0x5361)

Assert-TextContains 'docs/index.html' 'href="manual/"'
Assert-TextContains 'docs/index.html' 'href="changelog/"'
Assert-TextContains 'docs/index.html' 'href="faq/"'
Assert-TextContains 'docs/index.html' 'id="creation"'
$homepage = Get-Content -Raw -Encoding UTF8 -LiteralPath 'docs/index.html'
foreach ($retired in @('id="assistantTitle"', '10-creative-assistant.png', 'smart-search2.png', 'assets/manual/video-detail.png', 'assets/manual/12-toolbox.png')) {
  if ($homepage.Contains($retired)) { throw "Homepage still references retired content: $retired" }
}
Assert-FileExists 'docs/assets/screenshots/material-library.webp'
Assert-FileExists 'docs/assets/demo/preview.webp'
Assert-FileExists 'docs/assets/demo/preview-en.webp'
Assert-TextContains 'docs/index.html' 'assets/demo/preview.webp'
foreach ($screenshot in @('smart-search.webp', 'video-storyboard.webp')) {
  Assert-FileExists "docs/assets/screenshots/$screenshot"
  Assert-TextContains 'docs/index.html' "assets/screenshots/$screenshot"
}
Assert-TextContains 'docs/index.html' 'id="toolboxTitle"'
Assert-TextContains 'docs/index.html' ([string]([char]0x56FE) + [string]([char]0x7247) + [string]([char]0x6E05) + [string]([char]0x6670) + [string]([char]0x5316))
Assert-TextContains 'docs/index.html' ([string]([char]0x89C6) + [string]([char]0x9891) + [string]([char]0x589E) + [string]([char]0x5F3A))
Assert-TextContains 'docs/index.html' '50,000'
Assert-TextContains 'docs/index.html' $memoryRequirement
Assert-TextContains 'docs/index.html' '"memoryRequirements": "16 GB RAM or more"'
Assert-TextContains 'docs/faq/index.html' $minimumMemoryRequirement
$homeContent = Get-Content -Raw -Encoding UTF8 -LiteralPath 'docs/index.html'
if ($homeContent.Contains('home-particle-scroll.js') -or
    $homeContent.Contains('http-equiv="origin-trial"') -or
    $homeContent.Contains('particle-scroll-source')) {
  throw 'The homepage must keep its interactive content outside Particle Scroll canvas'
}

$nonHomePages = @(
  'docs/manual/index.html',
  'docs/faq/index.html',
  'docs/changelog/index.html',
  'docs/changelog/v1.0.1/index.html',
  'docs/changelog/v2.0.0/index.html',
  'docs/changelog/v2.0.1/index.html',
  'docs/changelog/v2.1.0/index.html',
  'docs/changelog/v2.2.0/index.html',
  'docs/changelog/v2.2.1/index.html',
  'docs/changelog/v2.3.0/index.html',
  'docs/changelog/v2.4.0/index.html',
  'docs/changelog/v2.4.4/index.html',
  'docs/changelog/v2.5.0/index.html',
  'docs/changelog/v2.6.0/index.html',
  'docs/changelog/v2.7.0/index.html'
)

foreach ($page in $nonHomePages) {
  $content = Get-Content -Raw -Encoding UTF8 -LiteralPath $page
  if ($content.Contains('home-particle-scroll.js')) {
    throw "Particle Scroll must only load on the homepage: $page"
  }
  if ($content.Contains('http-equiv="origin-trial"')) {
    throw "Origin Trial token must only load on the homepage: $page"
  }
}

# Keep existing homepage destinations stable while changing feature copy.
Assert-TextContains 'docs/index.html' 'releases/download/v2.0.0/'
Assert-TextContains 'docs/index.html' 'pan.baidu.com/s/1jdUj8FZCE7Td8KqfQAQ3PQ?pwd=kjkc'
Assert-TextContains 'docs/index.html' 'href="https://github.com/qianqianhaiou/ClipKnife"'

Assert-TextContains 'docs/manual/index.html' 'data-doc-src="../content/manual.md"'
Assert-TextContains 'docs/faq/index.html' 'data-doc-src="../content/faq.md"'
Assert-TextContains 'docs/changelog/v1.0.1/index.html' 'data-doc-src="../../content/changelog/v1.0.1.md"'
Assert-TextContains 'docs/changelog/v2.0.0/index.html' 'data-doc-src="../../content/changelog/v2.0.0.md"'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.0.0/"'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.2.1/"'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.3.0/"'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.4.0/"'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.4.4/"'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.5.0/"'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.6.0/"'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.7.0/"'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.8.10/"'
Assert-TextContains 'docs/changelog/v2.8.10/index.html' 'data-doc-src="../../content/changelog/v2.8.10.md"'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.8.10/'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.9.0/"'
Assert-TextContains 'docs/changelog/v2.9.0/index.html' 'data-doc-src="../../content/changelog/v2.9.0.md"'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.9.0/'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.10.0/"'
Assert-TextContains 'docs/changelog/v2.10.0/index.html' 'data-doc-src="../../content/changelog/v2.10.0.md"'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.10.0/'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.10.2/"'
Assert-TextContains 'docs/changelog/v2.10.2/index.html' 'data-doc-src="../../content/changelog/v2.10.2.md"'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.10.2/'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.11.0/"'
Assert-TextContains 'docs/changelog/v2.11.0/index.html' 'data-doc-src="../../content/changelog/v2.11.0.md"'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.11.0/'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.12.0/"'
Assert-TextContains 'docs/changelog/v2.12.0/index.html' 'data-doc-src="../../content/changelog/v2.12.0.md"'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.12.0/'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.12.2/"'
Assert-TextContains 'docs/changelog/v2.12.2/index.html' 'data-doc-src="../../content/changelog/v2.12.2.md"'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.12.2/'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.12.4/"'
Assert-TextContains 'docs/changelog/v2.12.4/index.html' 'data-doc-src="../../content/changelog/v2.12.4.md"'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.12.4/'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.12.6/"'
Assert-TextContains 'docs/changelog/v2.12.6/index.html' 'data-doc-src="../../content/changelog/v2.12.6.md"'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.12.6/'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.12.8/"'
Assert-TextContains 'docs/changelog/v2.12.8/index.html' 'data-doc-src="../../content/changelog/v2.12.8.md"'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.12.8/'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.12.10/"'
Assert-TextContains 'docs/changelog/v2.12.10/index.html' 'data-doc-src="../../content/changelog/v2.12.10.md"'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.12.10/'
Assert-TextContains 'docs/changelog/index.html' 'href="v2.12.12/"'
Assert-TextContains 'docs/changelog/v2.12.12/index.html' 'data-doc-src="../../content/changelog/v2.12.12.md"'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.12.12/'
Assert-TextContains 'docs/changelog/v2.3.0/index.html' 'data-doc-src="../../content/changelog/v2.3.0.md"'
Assert-TextContains 'docs/changelog/v2.4.0/index.html' 'data-doc-src="../../content/changelog/v2.4.0.md"'
Assert-TextContains 'docs/changelog/v2.4.4/index.html' 'data-doc-src="../../content/changelog/v2.4.4.md"'
Assert-TextContains 'docs/changelog/v2.5.0/index.html' 'data-doc-src="../../content/changelog/v2.5.0.md"'
Assert-TextContains 'docs/changelog/v2.6.0/index.html' 'data-doc-src="../../content/changelog/v2.6.0.md"'
Assert-TextContains 'docs/changelog/v2.7.0/index.html' 'data-doc-src="../../content/changelog/v2.7.0.md"'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.0.0/'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.2.1/'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.3.0/'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.4.0/'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.4.4/'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.5.0/'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.6.0/'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/changelog/v2.7.0/'

Assert-TextContains 'docs/assets/docs.js' 'function renderMarkdown'
Assert-TextContains 'docs/assets/docs.js' 'data-doc-src'
Assert-TextContains 'docs/assets/docs.js' 'function scrollToLocationHash'

Assert-TextContains 'docs/content/manual.md' $manualTitle
Assert-TextContains 'docs/content/manual.md' ([string]([char]0x8FD1) + [string]([char]0x4F3C) + [string]([char]0x6A21) + [string]([char]0x5F0F))
Assert-TextContains 'docs/content/manual.md' ([string]([char]0x8BCD) + [string]([char]0x7EA7) + [string]([char]0x65F6) + [string]([char]0x95F4) + [string]([char]0x6233))
Assert-TextContains 'docs/content/manual.md' '../assets/manual/01-first-launch.png'
Assert-TextContains 'docs/content/manual.md' '50,000'
Assert-TextContains 'docs/content/manual.md' 'MCP'
Assert-TextContains 'docs/content/manual.md' 'Real-ESRGAN'
Assert-TextContains 'docs/content/manual.md' 'Video2X'
Assert-TextContains 'docs/content/faq.md' $faqTitle
Assert-TextContains 'docs/content/faq.md' ([string]([char]0x8FD1) + [string]([char]0x4F3C) + [string]([char]0x6A21) + [string]([char]0x5F0F))
Assert-TextContains 'docs/content/faq.md' ([string]([char]0x8BCD) + [string]([char]0x7EA7) + [string]([char]0x65F6) + [string]([char]0x95F4) + [string]([char]0x6233))
Assert-TextContains 'docs/content/faq.md' '../privacy/'
Assert-TextContains 'docs/content/faq.md' 'WAV'
Assert-TextContains 'docs/content/faq.md' 'Vulkan'
Assert-TextContains 'docs/content/faq.md' ([string]([char]0x56FE) + [string]([char]0x7247) + [string]([char]0x6E05) + [string]([char]0x6670) + [string]([char]0x5316))
Assert-TextContains 'docs/content/faq.md' ([string]([char]0x89C6) + [string]([char]0x9891) + [string]([char]0x589E) + [string]([char]0x5F3A))
Assert-TextContains 'manual/website-assets.md' '06-task-center.png'
Assert-TextContains 'manual/website-assets.md' '15-toolbox-video-enhance.png'
Assert-TextContains 'docs/content/changelog/v1.0.1.md' '# v1.0.1'
Assert-TextContains 'docs/content/changelog/v1.0.1.md' '2026-06-24'
Assert-TextContains 'docs/content/changelog/v2.0.0.md' '# v2.0.0'
Assert-TextContains 'docs/content/changelog/v2.0.0.md' 'WAV'
Assert-TextContains 'docs/content/changelog/v2.0.0.md' 'Real-ESRGAN'
Assert-TextContains 'docs/content/changelog/v2.0.0.md' 'Video2X'
Assert-TextContains 'docs/content/changelog/v2.0.0.md' '50,000'
Assert-TextContains 'docs/content/changelog/v2.0.0.md' $gpuRequirement

Assert-TextContains 'docs/index.html' 'assets/demo-host.js'
Assert-TextContains 'docs/index.html' 'assets/home.js'
Assert-FileExists 'docs/assets/home.js'
Assert-TextContains 'docs/sitemap.xml' 'https://clipknife.cn/demo/'
Assert-TextContains 'docs/robots.txt' 'Allow: /'

& node --test 'tests/*.test.cjs'
if ($LASTEXITCODE -ne 0) {
  throw "Documentation tests failed with exit code $LASTEXITCODE"
}

foreach ($check in @('scripts/image-metadata.cjs', 'scripts/build-site.cjs', 'scripts/prerender-docs.cjs', 'scripts/prerender-guides.cjs')) {
  & node $check --check
  if ($LASTEXITCODE -ne 0) { throw "Static generation check failed: $check" }
}
& node scripts/check-site.cjs
if ($LASTEXITCODE -ne 0) { throw 'Site integrity check failed' }
& node scripts/build-regions.cjs all
if ($LASTEXITCODE -ne 0) { throw 'Regional website build failed' }
& node scripts/check-regions.cjs
if ($LASTEXITCODE -ne 0) { throw 'Regional website integrity check failed' }
& node scripts/build-regions.cjs global --upload
if ($LASTEXITCODE -ne 0) { throw 'International docs-global build failed' }
& node scripts/check-regions.cjs --upload
if ($LASTEXITCODE -ne 0) { throw 'International docs-global integrity check failed' }
Write-Host 'docs-site validation passed; docs-global updated and verified'
