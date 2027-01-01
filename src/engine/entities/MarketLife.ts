/**
 * @file Cảnh sống của Phường thị: gom sinh vật (marketFauna.ts) và đồ vật cử động (marketDecor.ts) vào một nhóm.
 * `VillageScene` sở hữu, chỉ hiện và cập nhật khi đang ở Phường thị. Số liệu ở src/data/market.ts.
 */
import * as THREE from 'three';
import { MarketDecor } from './marketDecor';
import { MarketFauna } from './marketFauna';

export class MarketLife {
  readonly group = new THREE.Group();

  private readonly fauna: MarketFauna;
  private readonly decor: MarketDecor;

  constructor() {
    let seed = 131;
    // Dãy số riêng như môi trường, để cảnh trang trí không làm lệch `Math.random` của trận đánh.
    const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide });
    this.fauna = new MarketFauna(material, random);
    this.decor = new MarketDecor(material, random);
    this.group.name = 'marketLife';
    this.group.add(this.fauna.group, this.decor.group);
  }

  update(dt: number, player: Readonly<{ x: number; z: number }>): void {
    this.fauna.update(dt, player);
    this.decor.update(dt, player);
  }
}
