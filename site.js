"use strict"

const home = document.querySelector("#home")
const research = document.querySelector("#research")
const heading = document.querySelector("#heading")
const back = document.querySelector(".back")
const projectMeta = document.querySelector("#project-meta")
const items = document.querySelector("#items")
const empty = document.querySelector("#empty")
const theme = document.querySelector(".theme-toggle")

function setTheme(dark) {
  document.documentElement.dataset.theme = dark ? "dark" : "light"
  theme.setAttribute("aria-pressed", String(dark))
  document.querySelector('meta[name="theme-color"]').content =
    getComputedStyle(document.documentElement).getPropertyValue("--paper").trim()
}

setTheme(document.documentElement.dataset.theme === "dark")
theme.addEventListener("click", () => {
  effects.changeTheme(theme, () => {
    setTheme(document.documentElement.dataset.theme !== "dark")
    try {
      localStorage.setItem("wakals-theme", document.documentElement.dataset.theme)
    } catch {}
  })
})

const svgNS = "http://www.w3.org/2000/svg"

function element(tag, className, text) {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

function icon(path, className) {
  const svg = document.createElementNS(svgNS, "svg")
  const shape = document.createElementNS(svgNS, "path")
  svg.setAttribute("viewBox", "0 0 24 24")
  svg.setAttribute("aria-hidden", "true")
  if (className) svg.setAttribute("class", className)
  shape.setAttribute("d", path)
  svg.append(shape)
  return svg
}

function newestFirst(entries = []) {
  return [...entries].sort((a, b) => (b.date || "").localeCompare(a.date || ""))
}

function metadata(item) {
  const row = element("div", "metadata")
  if (item.date) {
    const date = element("time", "", item.date.replaceAll("-", "."))
    date.dateTime = item.date
    row.append(date)
  }
  for (const [label, url] of [["Project", item.website], ["Paper", item.paper], ["Code", item.code]]) {
    if (!url) continue
    const link = element("a", "", label)
    link.href = url
    if (!["file:", "http:", "https:"].includes(link.protocol)) continue
    link.target = "_blank"
    link.rel = "noopener noreferrer"
    link.append(icon("M5 19 19 5M6 5h13v13"))
    row.append(link)
  }
  row.hidden = !row.childElementCount
  return row
}

function projectLink(project, className) {
  const link = element("a", className, project.title)
  link.href = "#/research/" + encodeURIComponent(project.id)
  return link
}

function projectRow(project) {
  const row = element("article", "project")
  const cover = project.cover
  const art = element("div", "project-art")
  const image = element("img", "project-image")
  image.loading = "lazy"
  image.alt = ""
  function placeholder() {
    art.classList.add("placeholder")
    image.className = "folder-image"
    image.onerror = null
    image.src = "assets/archive.webp"
  }
  if (cover) {
    image.onerror = placeholder
    image.src = cover
  } else placeholder()
  art.append(image)
  effects.spotlight(row, art)

  const info = element("div", "project-info")
  const title = element("h2")
  title.append(projectLink(project, "project-title"))
  const arrow = element("span", "round")
  arrow.append(icon("M4 12h16m-7-7 7 7-7 7"))
  info.append(title, arrow, metadata(project))
  row.append(art, info)
  return row
}

// Only videos without a poster need a frame before the first tap.
const previews = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue
    previews.unobserve(target)
    if (!target.hasAttribute("src")) {
      target.preload = "metadata"
      target.src = target.dataset.src
    }
  }
}, { rootMargin: "240px" })

const visiblePlayers = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (isIntersecting || target.paused || target.webkitDisplayingFullscreen) continue
    if (document.pictureInPictureElement === target || document.fullscreenElement === target) continue
    target.pause()
  }
})

function player(update) {
  const film = element("div", "film")
  const video = element("video")
  video.playsInline = true
  video.preload = "none"
  video.dataset.src = update.video
  video.setAttribute("aria-label", update.title)
  film.append(video)

  const cover = element("img", "cover")
  const play = element("button", "play")
  const badge = element("span", "beam")
  let previewFrame = false
  play.type = "button"
  play.append(badge)

  function fitVideo() {
    if (video.videoHeight) film.style.setProperty("--ratio", video.videoWidth / video.videoHeight)
  }

  function reset(failed = false) {
    film.classList.remove("started", "waiting")
    video.controls = false
    play.hidden = false
    play.setAttribute("aria-label", (failed ? "Retry " : "Play ") + update.title)
    badge.replaceChildren(failed
      ? icon("M4 10a8 8 0 1 1 1.2 6M4 4v6h6")
      : icon("M6 4.7c0-1.3 1.1-2 2.3-1.3l12.1 7.2q1.8 1.4 0 2.8L8.3 20.6C7.1 21.3 6 20.6 6 19.3Z", "play-icon"))
    cover.hidden = !cover.naturalWidth
    if (!cover.hidden) film.style.setProperty("--ratio", cover.naturalWidth / cover.naturalHeight)
  }

  reset()
  if (update.poster) {
    cover.alt = ""
    cover.loading = "lazy"
    cover.hidden = false
    cover.onload = () => {
      if (play.hidden) return
      cover.hidden = false
      film.style.setProperty("--ratio", cover.naturalWidth / cover.naturalHeight)
    }
    cover.onerror = () => {
      cover.hidden = true
      if (video.isConnected) previews.observe(video)
    }
    cover.src = update.poster
    film.append(cover)
  } else {
    previews.observe(video)
  }
  film.append(play)
  visiblePlayers.observe(video)

  video.addEventListener("loadedmetadata", () => {
    if (cover.hidden) fitVideo()
    if (video.paused && !video.error) {
      previewFrame = true
      video.currentTime = Math.min(.12, video.duration / 2) || 0
    }
  })
  play.addEventListener("click", () => {
    previews.unobserve(video)
    if (film.classList.contains("waiting")) {
      video.pause()
      reset()
      return
    }
    if (!video.hasAttribute("src") || video.error) {
      video.src = update.video
    } else if (previewFrame) {
      video.currentTime = 0
    }
    previewFrame = false
    film.classList.add("waiting")
    play.setAttribute("aria-label", "Cancel")
    // Keep play() in the tap handler for mobile browsers.
    video.play().catch(error => reset(error.name !== "AbortError"))
  })
  video.addEventListener("play", () => {
    for (const other of items.querySelectorAll("video")) {
      if (other !== video) other.pause()
    }
  })
  video.addEventListener("playing", () => {
    if (play.hidden) return
    const keyboard = play.matches(":focus-visible")
    fitVideo()
    film.classList.remove("waiting")
    film.classList.add("started")
    cover.hidden = play.hidden = true
    video.controls = true
    if (keyboard) video.focus({ preventScroll: true })
    film.scrollIntoView({
      block: "nearest",
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
    })
  })
  video.addEventListener("ended", () => {
    reset()
    if (cover.hidden) video.currentTime = 0
  })
  video.addEventListener("error", () => reset(true))
  return film
}

function article(body) {
  const prose = element("div", "prose")
  for (const part of body.trim().split(/\n\s*\n/)) {
    const block = part.trim()
    const image = block.match(/^!\[([^\]]*)\]\((.+)\)$/)
    if (image) {
      const img = element("img")
      img.loading = "lazy"
      img.alt = image[1]
      img.src = image[2]
      prose.append(img)
    } else if (block.startsWith("## ")) {
      prose.append(element("h3", "", block.slice(3)))
    } else {
      prose.append(element("p", "", block))
    }
  }
  return prose
}

// Aceternity Compare, using a native range for mouse, touch and keyboard input.
function compareImages(dialog, toolbar, full) {
  const modes = element("div", "modes")
  modes.setAttribute("role", "group")
  modes.setAttribute("aria-label", "Image layout")
  const compare = element("button", "", "Compare")
  const pairs = element("button", "", "Pair")
  compare.type = pairs.type = "button"
  modes.append(compare, pairs)
  toolbar.prepend(modes)

  const divider = element("span", "divider")
  divider.append(icon("M9 8l-4 4 4 4m6-8 4 4-4 4"))
  const slider = element("input", "split")
  slider.type = "range"
  slider.value = "50"
  slider.setAttribute("aria-label", "Reveal input image")
  slider.oninput = () => {
    full.style.setProperty("--split", slider.value + "%")
    slider.setAttribute("aria-valuetext", slider.value + "% input, " + (100 - slider.value) + "% target")
  }
  slider.oninput()
  full.append(divider, slider)

  function select(split) {
    dialog.dataset.mode = split ? "compare" : "pairs"
    compare.setAttribute("aria-pressed", String(split))
    pairs.setAttribute("aria-pressed", String(!split))
    slider.hidden = divider.hidden = !split
    if (dialog.open) effects.slide(full, split ? -1 : 1)
  }
  compare.onclick = () => { if (slider.hidden) select(true) }
  pairs.onclick = () => { if (!slider.hidden) select(false) }
  select(true)
}

function enlarge(preview, label) {
  for (const video of items.querySelectorAll("video")) video.pause()
  const dialog = element("dialog", "enlarged")
  dialog.setAttribute("aria-label", label.firstChild.textContent)
  const toolbar = element("div", "viewer-tools")
  const close = element("button", "round")
  close.type = "button"
  close.setAttribute("aria-label", "Close")
  close.append(icon("M6 6l12 12M6 18 18 6"))
  toolbar.append(close)
  const figure = element("figure")
  const full = element("div", "figure-images")
  const images = [...preview.querySelectorAll("img")]
  for (const img of images) {
    const copy = img.cloneNode()
    copy.loading = "eager"
    full.append(copy)
  }
  // Only overlay images that can share one coordinate system without cropping.
  if (images.length === 2) {
    const [a, b] = images
    function enableComparison() {
      const ratio = a.naturalWidth / a.naturalHeight
      if (ratio && ratio === b.naturalWidth / b.naturalHeight) {
        dialog.style.setProperty("--image-ratio", ratio)
        compareImages(dialog, toolbar, full)
      }
    }
    if (a.naturalWidth && b.naturalWidth) enableComparison()
    else {
      // The preview can be tapped while its second image is still loading.
      Promise.all(images.map(img => img.decode())).then(() => {
        if (dialog.open) enableComparison()
      }).catch(() => {}) // Leave the individual images and their alt text available.
    }
  }
  figure.append(full, label.cloneNode(true))
  dialog.append(toolbar, figure)
  close.onclick = () => dialog.close()
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close()
  }
  dialog.onclose = () => dialog.remove()
  items.append(dialog)
  dialog.showModal()
  effects.slide(full, 0)
}

function gallery(figures) {
  const grid = element("div", "gallery")
  for (const { images, caption, value, previewRatio } of figures) {
    const figure = element("figure")
    const preview = element("button", "figure-images")
    preview.type = "button"
    preview.setAttribute("aria-label", "Enlarge " + caption)
    preview.setAttribute("aria-haspopup", "dialog")
    if (previewRatio) preview.style.setProperty("--preview-ratio", previewRatio)
    for (const { src, alt } of images) {
      const img = element("img")
      img.loading = "lazy"
      img.alt = alt
      img.src = src
      preview.append(img)
    }
    const label = element("figcaption")
    label.append(element("span", "", caption))
    if (value) label.append(element("strong", "", value))
    preview.onclick = () => enlarge(preview, label)
    figure.append(preview, label)
    grid.append(figure)
  }
  return grid
}

function updateRow(update, index) {
  const row = element("article", "update")
  const title = element("h2")
  row.append(title, metadata(update))
  if (update.video) row.append(player(update))
  if (update.figures?.length) row.append(gallery(update.figures))
  if (update.body) {
    const prose = article(update.body)
    prose.id = "post-" + index
    prose.hidden = true
    const toggle = element("button", "article-toggle", update.title)
    toggle.type = "button"
    toggle.append(icon("M5 9l7 7 7-7", "expand"))
    toggle.setAttribute("aria-expanded", "false")
    toggle.setAttribute("aria-controls", prose.id)
    toggle.onclick = () => {
      prose.hidden = !prose.hidden
      toggle.setAttribute("aria-expanded", String(!prose.hidden))
    }
    title.append(toggle)
    row.append(prose)
  } else {
    title.textContent = update.title
    // A standalone film may share its title with the project.
    title.hidden = !!update.video && update.title === heading.textContent
  }
  return row
}

const catalog = newestFirst(projects.map(project => {
  const updates = newestFirst(project.updates)
  const id = project.id || project.title
  const cover = project.cover || updates.find(update => update.poster)?.poster
  return { ...project, id, updates, cover, date: project.date || updates[0]?.date }
}))

const nav = document.querySelector(".tools nav")
const projectToggle = nav.querySelector(".project-toggle")
const projectMenu = nav.querySelector("#project-menu")
const projectIcons = nav.querySelector("#project-icons").content
const projectLinks = new Map()
for (const project of catalog) {
  const link = projectLink(project)
  const glyph = projectIcons.getElementById(project.id)
  link.prepend(glyph || icon("M6 2h8l6 6v12q0 2-2 2H6q-2 0-2-2V4q0-2 2-2Zm7 2v5h5Z"))
  projectMenu.append(link)
  projectLinks.set(project, link)
}

function setMenu(open) {
  projectMenu.hidden = !open
  projectToggle.setAttribute("aria-expanded", String(open))
}
projectToggle.addEventListener("click", () => setMenu(projectMenu.hidden))
projectMenu.addEventListener("click", event => {
  if (!event.target.closest("a")) return
  setMenu(false)
  projectToggle.focus({ preventScroll: true })
})
function closeOutside(event) {
  if (!projectMenu.hidden && !projectToggle.contains(event.target) && !projectMenu.contains(event.target)) {
    setMenu(false)
  }
}
document.addEventListener("click", closeOutside)
document.addEventListener("focusin", closeOutside)
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !projectMenu.hidden) {
    setMenu(false)
    projectToggle.focus({ preventScroll: true })
  }
})

function selectLink(inResearch, project) {
  setMenu(false)
  const active = inResearch ? projectLinks.get(project) || projectMenu.firstElementChild : nav.querySelector("a")
  nav.querySelector("[aria-current]")?.removeAttribute("aria-current")
  active.setAttribute("aria-current", "page")
}

const prints = home.querySelector(".prints")
for (const { cover } of catalog.filter(project => project.cover).slice(0, 2)) {
  const preview = element("img")
  preview.alt = ""
  preview.draggable = false
  preview.loading = "lazy"
  preview.fetchPriority = "low"
  preview.onerror = () => { preview.hidden = true }
  preview.src = cover
  prints.append(preview)
}

// Keep the selected project in view when returning to a long list.
history.scrollRestoration = "manual"
let listScroll
let currentProject

function render() {
  const [, section, id] = location.hash.split("/")
  const inResearch = section === "research"
  const project = inResearch && catalog.find(entry => encodeURIComponent(entry.id) === id)
  const entries = project ? project.updates : catalog
  const returning = currentProject && inResearch && !project && listScroll !== undefined
  if (project) {
    // A shortcut can open a project without a previous position in the catalog.
    listScroll = document.body.dataset.view === "catalog" ? window.scrollY : undefined
  }

  previews.disconnect()
  visiblePlayers.disconnect()
  for (const video of items.querySelectorAll("video")) {
    video.pause()
    video.removeAttribute("src")
    video.load()
  }
  items.replaceChildren()
  projectMeta.replaceChildren()

  home.hidden = inResearch
  research.hidden = !inResearch
  selectLink(inResearch, project)
  document.body.dataset.view = !inResearch ? "home" : !entries.length ? "empty" : project ? "content" : "catalog"
  if (inResearch) {
    if (project) heading.textContent = project.title
    else heading.replaceChildren("Research ", element("em", "", "Artifacts"))
    back.href = project ? "#/research" : "#/"
    back.setAttribute("aria-label", project ? "All projects" : "Home")
    if (project) projectMeta.append(metadata(project))
    empty.hidden = !!entries.length
    empty.querySelector("p").textContent = project ? "No updates yet" : "No projects yet"
    items.append(...entries.map(project ? updateRow : projectRow))
  }
  document.title = inResearch ? heading.textContent + " · wakals" : "wakals"
  effects.enter(!inResearch)
  window.scrollTo(0, returning ? listScroll : 0)
  const previousLink = returning && items.children[catalog.indexOf(currentProject)]?.querySelector("a")
  if (previousLink) previousLink.scrollIntoView({ block: "nearest" })
  currentProject = project
  return previousLink || (inResearch ? heading : home.querySelector(".portal"))
}

window.addEventListener("hashchange", () => {
  render().focus({ preventScroll: true })
})
render()
