# Hiệu ứng pixelfx

Bốn sprite sheet xuất từ [patch-gg/pixelfx](https://github.com/patch-gg/pixelfx) 0.3.1, commit `5294518`, giấy phép MIT (xem `LICENSE`, phải giữ kèm ảnh). Không dùng font của repo đó.

Xuất lại, chạy trong bản clone của pixelfx:

```
node tools/render.mjs lightning/lightning-strike shadow/dark-explosion impacts/ground-slam --sheet --no-actor
```

`dragon-blast.png` là `explosions/plasma-explosion` đổi màu, thêm:

```
--opts '{"palette":["#04201f","#0a4a48","#0f8a78","#2fd0a4","#8cf5cf","#dcfff0","#ffffff"],"accent":["#3a1a05","#8a4a10","#e09a2a","#ffd46a","#fff0c0"]}'
```

Cỡ frame, số cột và điểm chạm sàn khai báo ở `src/data/spriteEffects.ts`.
