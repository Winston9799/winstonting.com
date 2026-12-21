# 首页地球的视频

每个地点一个文件夹，文件夹名就是 `src/lib/destinations.ts` 里的 `id`。

```
public/videos/
  sweden/      1.mp4  2.mp4 …   (可选封面：1.jpg  2.jpg …)
  italy/
  switzerland/
  france/
  istanbul/
```

- 视频按 1.mp4、2.mp4… 编号。加第 2 个以上的视频，也要在 `destinations.ts` 里该地点的 `videos` 里多写一行。
- 格式：MP4（H.264），720p，10–20 秒，每个最好 10MB 以内。
- iPhone 拍的 .mov（HEVC）在很多浏览器放不了，要先转成 MP4。
