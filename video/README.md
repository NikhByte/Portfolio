# Showcase video

Remotion project that renders the product video for this repo.

```bash
npm install
npm run dev        # Remotion Studio: preview pacing and text
npx remotion render ReadmeDemo out/readme-demo.mp4   # 1920x1080, 30 fps
npx remotion render SocialDemo out/social-demo.mp4   # 1080x1920, 30 fps
```

Scenes live in `src/project.ts` (headline, subtext and one animated mockup each).
The README GIF is `docs/media/demo.gif`, made from the 16:9 render with ffmpeg.
