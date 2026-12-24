/**
 * @file Interface chung của mọi hệ thống gameplay (`GameSystem`) và thông tin mỗi frame (`FrameContext`).
 * Hệ thống mới triển khai interface này rồi thêm vào danh sách `systems` của `SandboxEngine`.
 */
import type * as THREE from 'three';

/** Những gì mọi hệ thống cần biết trong một frame. Cùng một object suốt vòng đời, và luôn đọc ra giá trị mới nhất. */
export interface FrameContext {
  readonly camera: THREE.PerspectiveCamera;
  /** Góc xoay để tấm phẳng quay về phía camera. */
  readonly billboard: THREE.Quaternion;
  /** Đang trong ván và chưa có kết quả. False thì đồng hồ của màn đứng yên. */
  readonly isRunning: boolean;
  /** Kỹ năng và chiêu còn hoạt động: đang trong ván và người chơi còn sống. */
  readonly canFight: boolean;
}

/**
 * Một hệ thống gameplay. Khai báo trong danh sách `systems` của `SandboxEngine` là đủ để được cập nhật theo thứ tự, dừng
 * khi tạm dừng, và về đầu ván cùng các hệ thống khác.
 */
export interface GameSystem {
  update(dt: number, frame: FrameContext): void;
  /** Về đầu ván. Phải đặt lại mọi trạng thái của ván, và gọi nhiều lần vẫn an toàn. */
  reset(): void;
  /** Chỉ cần khi có thứ mà việc dọn scene không tự giải phóng được, như listener hoặc timer. */
  dispose?(): void;
}
