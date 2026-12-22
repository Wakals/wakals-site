// 每个项目放一个对象，格式见 README.md。文件路径相对于 index.html。
const projects = [
  {
    id: "think-with-code",
    title: "Think with Code",
    date: "2026-12",
    updates: [
      {
        title: "Think with Code",
        video: "content/think-with-code/think-with-code.mp4",
        poster: "content/think-with-code/cover.jpg"
      }
    ]
  },
  {
    id: "omnitaskonomy",
    title: "OmniTaskonomy",
    date: "2026-09",
    website: "https://omni-taskonomy.github.io/",
    paper: "https://arxiv.org/abs/2609.38079",
    code: "https://github.com/para-lost/OmniTaskonomy",
    updates: [
      {
        title: "When does visual generation improve visual understanding?",
        video: "content/omnitaskonomy/overview.mp4",
        poster: "content/omnitaskonomy/overview.jpg"
      },
      {
        title: "Accuracy gains over image‑to‑text training alone",
        figures: [
          {
            caption: "Jigsaw → 2D ordering",
            value: "+6.8 pp",
            previewRatio: "1 / 1",
            images: [
              { src: "content/omnitaskonomy/jigsaw-input.png", alt: "Four shuffled tiles of a poolside scene" },
              { src: "content/omnitaskonomy/jigsaw-target.png", alt: "The tiles in the correct order" }
            ]
          },
          {
            caption: "Euclidean depth → Metric 3D relation",
            value: "+3.8 pp",
            previewRatio: "1 / 1",
            images: [
              { src: "content/omnitaskonomy/i2i_euclidean_depth-input.png", alt: "A kitchen with an island and a staircase" },
              { src: "content/omnitaskonomy/i2i_euclidean_depth-target.png", alt: "Depth map of the kitchen" }
            ]
          },
          {
            caption: "Object pointing → Counting",
            value: "+2.0 pp",
            previewRatio: "4 / 3",
            images: [
              { src: "content/omnitaskonomy/i2i_object_pointing-input.png", alt: "Gulls flying over a pier" },
              { src: "content/omnitaskonomy/i2i_object_pointing-target.png", alt: "A red dot marks each gull" }
            ]
          },
          {
            caption: "2.5D segmentation → Category recognition",
            value: "+1.2 pp",
            previewRatio: "4 / 3",
            images: [
              { src: "content/omnitaskonomy/i2i_segmentation_25d-input.png", alt: "A room with shelves and a doorway" },
              { src: "content/omnitaskonomy/i2i_segmentation_25d-target.png", alt: "The room segmented into surfaces" }
            ]
          }
        ]
      }
    ]
  }
]
