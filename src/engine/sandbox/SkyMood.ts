/**
 * @file Trời tối đi giữa ván: gộp mưa của Hoán Vũ, giông của rồng, cú nổ của Cửu U Trấn Hồn, yêu khí và trận tắt đèn (Thất Tinh Kiếm Trận) của boss và trời đỏ của dị tượng Trăng máu và trời xám của Mưa Sét rồi chỉnh đèn, màu trời, sương và độ sáng của sân ở một chỗ duy nhất.
 * `RainSystem`, `SerpentStorm` và `GatherBehavior` báo mức của mình, `SandboxEngine` gọi `remember` sau khi đổi sân hoặc đổi ngày đêm.
 */
import * as THREE from 'three';
import { BLOOD_MOON, THUNDERSTORM } from '../../data/anomalies';
import { SERPENT_STORM } from '../../data/serpentDragon';

export interface SkyMoodContext {
  sun: THREE.DirectionalLight;
  skyLight: THREE.HemisphereLight;
  /** Màu trời và màu sương. */
  skies: readonly THREE.Color[];
  /** Độ sáng của riêng cảnh vật so với bình thường. Nhân vật và quái không đổi theo. */
  setExposure(scale: number): void;
}

/** Đèn còn lại chừng này lúc mưa to nhất, và nền ngả về màu này. */
const RAIN_DIM = 0.55;
const RAIN_COLOR = new THREE.Color(0x14262f);

/** Đèn và cảnh vật còn lại chừng này lúc trời tối hẳn vì cú nổ của Cửu U Trấn Hồn. */
const DUSK = { light: 0.55, scenery: 0.64 } as const;

/** Đèn, cảnh vật và màu trời lúc yêu khí đặc nhất. */
const OMEN = { light: 0.45, scenery: 0.55, sky: new THREE.Color(0x1d0f33) } as const;

/** Lúc tắt đèn cho Thất Tinh Kiếm Trận. */
const BLACKOUT = { light: 0.5, scenery: 0.07, sky: new THREE.Color(0x020308) } as const;

const { lerp } = THREE.MathUtils;

export class SkyMood {
  private rain = 0;
  private gloom = 0;
  private flash = 0;
  private spark = 0;
  private dusk = 0;
  private shade = 0;
  private omen = 0;
  private blackout = 0;
  private blood = 0;
  private tempest = 0;
  private readonly tempestSky = new THREE.Color(THUNDERSTORM.sky.tint);
  private readonly bloodTint = new THREE.Color(BLOOD_MOON.tint);
  private readonly bloodSky = new THREE.Color(BLOOD_MOON.sky);

  // Mốc lúc trời quang.
  private sunIntensity = 0;
  private skyIntensity = 0;
  private readonly clearSkies: readonly THREE.Color[];
  /** Màu gốc của các đèn, cùng thứ tự với `lamps`. */
  private readonly lamps: readonly THREE.Color[];
  private readonly clearLamps: readonly THREE.Color[];

  private readonly tint = new THREE.Color(SERPENT_STORM.tint);
  private readonly stormSky = new THREE.Color(SERPENT_STORM.sky);
  private readonly flashSky = new THREE.Color(SERPENT_STORM.flash.color);

  constructor(private readonly context: SkyMoodContext) {
    const { sun, skyLight, skies } = context;
    this.clearSkies = skies.map((color) => color.clone());
    this.lamps = [sun.color, skyLight.color, skyLight.groundColor];
    this.clearLamps = this.lamps.map((color) => color.clone());
  }

  /** Lấy đèn và màu trời vừa đặt làm mốc lúc trời quang, rồi áp lại mưa và giông nếu đang có. */
  remember(): void {
    const { sun, skyLight, skies } = this.context;
    this.sunIntensity = sun.intensity;
    this.skyIntensity = skyLight.intensity;
    this.clearSkies.forEach((color, i) => color.copy(skies[i]));
    this.clearLamps.forEach((color, i) => color.copy(this.lamps[i]));
    this.apply();
  }

  /** @param strength mưa nặng hạt bao nhiêu, 0..1 */
  setRain(strength: number): void {
    if (this.rain === strength) return;
    this.rain = strength;
    this.apply();
  }

  /**
   * @param gloom trời tối vì giông bao nhiêu, 0..1; lên tới 1,5 khi rồng tung tuyệt kỹ
   * @param flash chớp xa đang sáng bao nhiêu, 0..1
   */
  setStorm(gloom: number, flash: number): void {
    if (this.gloom === gloom && this.flash === flash) return;
    this.gloom = gloom;
    this.flash = flash;
    this.apply();
  }

  /** @param strength trời tối một nhịp bao nhiêu, 0..1 */
  setDusk(strength: number): void {
    if (this.dusk === strength) return;
    this.dusk = strength;
    this.apply();
  }

  /** @param strength trời tối đi vì âm khí quanh boss bao nhiêu, 0..1 (`BossShroud`) */
  setShade(strength: number): void {
    if (this.shade === strength) return;
    this.shade = strength;
    this.apply();
  }

  /** @param strength trời tối và ngả tím vì yêu khí của boss bao nhiêu, 0..1 */
  setOmen(strength: number): void {
    if (this.omen === strength) return;
    this.omen = strength;
    this.apply();
  }

  /** @param strength sân tắt đèn gần hẳn vì trận kiếm của boss, 0..1. Nhân vật và quái vẫn giữ màu. */
  setBlackout(strength: number): void {
    if (this.blackout === strength) return;
    this.blackout = strength;
    this.apply();
  }

  /** @param strength trời đỏ vì trăng máu bao nhiêu, 0..1 */
  setBloodMoon(strength: number): void {
    if (this.blood === strength) return;
    this.blood = strength;
    this.apply();
  }

  /** @param level chớp của sét Mưa Sét đang sáng bao nhiêu, 0..1 */
  setSpark(level: number): void {
    if (this.spark === level) return;
    this.spark = level;
    this.apply();
  }

  /** @param strength trời sầm đi vì dị tượng Mưa Sét bao nhiêu, 0..1 */
  setTempest(strength: number): void {
    if (this.tempest === strength) return;
    this.tempest = strength;
    this.apply();
  }

  private apply(): void {
    const { rain, gloom, spark, dusk, omen, blackout, blood, tempest } = this;
    const { sun, skyLight, skies, setExposure } = this.context;
    const { light, scenery, tintStrength, flash: bolt } = SERPENT_STORM;
    // Chớp của giông rồng và của sét Mưa Sét dùng chung một kiểu loé.
    const flash = Math.max(this.flash, spark);
    const dim = lerp(1, RAIN_DIM, rain) * lerp(1, light, gloom) * lerp(1, DUSK.light, dusk) * lerp(1, OMEN.light, omen) * lerp(1, BLACKOUT.light, blackout) * lerp(1, DUSK.light, this.shade) * lerp(1, THUNDERSTORM.sky.light, tempest);
    sun.intensity = this.sunIntensity * (dim + flash * bolt.light);
    skyLight.intensity = this.skyIntensity * (dim + flash * bolt.light);
    for (let i = 0; i < this.lamps.length; i++) this.lamps[i].copy(this.clearLamps[i]).lerp(this.bloodTint, blood * BLOOD_MOON.tintStrength).lerp(this.tint, gloom * tintStrength);
    for (let i = 0; i < skies.length; i++) {
      skies[i].copy(this.clearSkies[i]).lerp(this.bloodSky, blood).lerp(this.tempestSky, tempest * 0.75).lerp(RAIN_COLOR, rain * 0.7).lerp(this.stormSky, Math.min(1, gloom)).lerp(this.flashSky, flash * bolt.sky).lerp(OMEN.sky, omen * 0.7).lerp(BLACKOUT.sky, blackout);
    }
    setExposure(lerp(1, scenery, gloom) * lerp(1, DUSK.scenery, dusk) * lerp(1, OMEN.scenery, omen) * lerp(1, BLACKOUT.scenery, blackout) * lerp(1, BLOOD_MOON.scenery, blood) * lerp(1, THUNDERSTORM.sky.scenery, tempest) + flash * bolt.scenery);
  }
}
