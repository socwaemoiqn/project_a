/**
 * @file Các tình huống có sẵn của Phòng thử, mở thẳng bằng địa chỉ `#thu/<mã>`, ví dụ `#thu/dong-bang`.
 * `TestPanel` đọc và gửi cho engine (`TestRoom`). Làm xong tính năng nào thì thêm một tình huống ở đây để người dùng bấm link là thấy ngay.
 */
import type { EnemyId } from '../data/enemies';
import { DEFAULT_LOADOUT, SKILL_IDS, SKILLS } from '../data/skills';
import type { TestSetup } from '../engine/sandbox/TestRoom';

export interface TestScene {
  name: string;
  /** Cần nhìn gì, một câu ngắn. */
  hint: string;
  setup: TestSetup;
}

const BASE: TestSetup = {
  stage: 'trial', skills: {}, loadout: DEFAULT_LOADOUT, groups: [], isEndless: true, isStill: true, isImmortal: true, hasWaves: false,
};

export const TEST_SCENES = {
  'trang-mau': {
    name: 'Dị tượng: Trăng máu', hint: 'Trời đỏ, quái di chuyển nhanh hơn 10% và đánh đau hơn 20%, Linh Thạch ×1,5. Trỏ vào huy hiệu trên thanh ải để xem lại luật. Phím T để làm lại.',
    setup: { ...BASE, anomaly: 'bloodMoon', isStill: false, skills: { ngu_kiem: 3 }, groups: [{ id: 'yeu_lang', count: 14 }, { id: 'thach_ma', count: 3 }] },
  },
  'suong-mu': {
    name: 'Dị tượng: Sương mù', hint: 'Chỉ rõ một vòng quanh nhân vật. Vùng cảnh báo đòn, đạn và mũi tên chỉ hướng vẫn thấy xuyên sương. Phím T để làm lại.',
    setup: { ...BASE, anomaly: 'mist', isStill: false, skills: { ngu_kiem: 3 }, groups: [{ id: 'yeu_lang', count: 24 }, { id: 'thach_ma', count: 5 }] },
  },
  'mua-set': {
    name: 'Dị tượng: Mưa Sét', hint: 'Sét đánh theo cặp, một tia quanh bạn và một tia vào quái; quái trúng mất máu theo phần trăm. Phím T để làm lại.',
    setup: { ...BASE, anomaly: 'thunder', isStill: false, skills: { ngu_kiem: 2 }, groups: [{ id: 'yeu_lang', count: 24 }, { id: 'thach_ma', count: 4 }] },
  },
  'linh-trieu': {
    name: 'Dị tượng: Linh Triều', hint: 'Đốm linh khí bay quanh sân, XP +20% và hồi chiêu nhanh hơn 15%. Phím T để làm lại.',
    setup: { ...BASE, anomaly: 'tide', isStill: false, skills: { ngu_kiem: 3 }, groups: [{ id: 'yeu_lang', count: 18 }] },
  },
  'trang-bi': {
    name: 'Trang bị: đủ hai bộ mốc 4', hint: 'Hào quang hai bộ dưới chân. Sói đang cháy chết thì nổ lan (bộ Liệt Hỏa); đỡ đúng lúc bằng chuột phải thì đóng băng quái quanh người (bộ Huyền Thủy). Phím T để làm lại.',
    setup: { ...BASE, gearSets: { fire: 4, water: 4, phoenix: 0, ocean: 0 }, isStill: false, isEndless: false, skills: { hoa_cau: 5, ngu_kiem: 2 }, groups: [{ id: 'yeu_lang', count: 30 }] },
  },
  'trang-bi-truc-co': {
    name: 'Trang bị Trúc Cơ: Phượng Diệm và Thương Hải mốc 4', hint: 'Hạ đủ 25 sói thì ba cầu lửa rơi xuống chỗ đông nhất (Thiên Hỏa). Bong bóng xanh quanh người là khiên (Thủy Thuẫn); để sói đánh vỡ thì đẩy lùi và đóng băng. Phím T để làm lại.',
    setup: { ...BASE, gearSets: { fire: 0, water: 0, phoenix: 4, ocean: 4 }, isImmortal: false, isStill: false, isEndless: false, skills: { hoa_cau: 5, ngu_kiem: 3 }, groups: [{ id: 'yeu_lang', count: 40 }] },
  },
  'the-tu': {
    name: 'Thể Tu: phân thân của Vương Thể', hint: 'Lướt bằng phím Shift giữa bầy sói: chỗ vừa đứng để lại phân thân, sói đuổi theo nó, hơn 2 giây sau thì nổ (hồi 8 giây). Đốm vàng quanh người là hào quang đầy Vương Thể. Phím T để làm lại.',
    setup: { ...BASE, isVuongBody: true, isStill: false, isEndless: false, skills: { ngu_kiem: 1 }, groups: [{ id: 'yeu_lang', count: 24 }] },
  },
  'than-the': {
    name: 'Thể Tu: lướt chấn sóng của Thần Thể', hint: 'Lướt bằng phím Shift giữa bầy sói: một vòng sóng ngọc dội ra, hất sói lùi lại (hồi 3 giây), rồi chạy nhanh hơn 15% trong 2 giây, có vệt ngọc dưới chân. Trên đầu có danh hiệu Thần Thể, quanh người là cột khí lam và tia điện. Tinh anh và boss bị thương nhưng không bị đẩy. Phân thân Vương Thể vẫn hoạt động (hồi 8 giây). Phím T để làm lại.',
    setup: { ...BASE, isVuongBody: true, isThanBody: true, isStill: false, isEndless: false, skills: { ngu_kiem: 1 }, groups: [{ id: 'yeu_lang', count: 40 }] },
  },
  'linh-thu': {
    name: 'Sự kiện: Linh thú ôm bảo vật', hint: 'Linh thú bỏ chạy khỏi bạn. Đuổi theo đánh, hạ trong 40 giây thì rơi một rương. Phím T để làm lại.',
    setup: { ...BASE, encounter: 'treasureBeast', isStill: false, skills: { ngu_kiem: 3 }, groups: [{ id: 'yeu_lang', count: 6 }] },
  },
  'ruong-phong-an': {
    name: 'Sự kiện: Rương phong ấn', hint: 'Đứng trong vòng ngọc đủ 15 giây thì phá được phong ấn. Bước ra thì ngừng đếm.',
    setup: { ...BASE, encounter: 'sealedChest', isStill: false, skills: { ngu_kiem: 3 }, groups: [{ id: 'yeu_lang', count: 10 }] },
  },
  'te-dan': {
    name: 'Sự kiện: Tế đàn', hint: 'Đứng trong vòng tím đủ 3 giây: máu tối đa giảm, sát thương tăng (xem bằng Tab). Rời vòng quá 1 giây thì đếm lại. Phím T để làm lại.',
    setup: { ...BASE, encounter: 'altar', isStill: false, skills: { ngu_kiem: 3 }, groups: [{ id: 'yeu_lang', count: 6 }] },
  },
  'tru-yeu': {
    name: 'Nhiệm vụ: Trừ yêu', hint: 'Đầu trận phải hạ 20 con trong 40 giây (từ nửa trận là 35) thì nhận Linh Thạch.',
    setup: { ...BASE, encounter: 'slayer', isStill: false, isEndless: false, skills: { ngu_kiem: 5, hoa_cau: 3 }, groups: [{ id: 'yeu_lang', count: 40 }] },
  },
  'giu-minh': {
    name: 'Nhiệm vụ: Giữ mình', hint: 'Né đàn sói 20 giây. Trúng một đòn là hỏng, đỡ được thì không sao.',
    setup: { ...BASE, encounter: 'unscathed', isStill: false, groups: [{ id: 'yeu_lang', count: 8 }] },
  },
  'nghich-chau': {
    name: 'Thiên Nghịch Châu', hint: 'Đứng yên cho đàn sói đánh chết, hoặc đi vài bước rồi chết: bảng hỏi hiện ra. Dùng châu thì quay về chỗ 3 giây trước. Phím T để làm lại.',
    setup: { ...BASE, hasPearl: true, isImmortal: false, isStill: false, isEndless: false, groups: [{ id: 'yeu_lang', count: 30 }, { id: 'thach_ma', count: 5 }] },
  },
  'ngu-hanh-tran': {
    name: 'Ngũ Hành Đại Trận', hint: 'Đủ năm hệ sẵn: vòng năm màu dưới chân, sau một giây trận năm cánh tự nổ, rồi 6 giây một lần (kỹ năng cấp 1). Bấm Q để xem Ngũ Hành Quyền tầm rộng thêm một nửa.',
    setup: { ...BASE, skills: { ngu_kiem: 1, thanh_lien: 1, tich_diet_chi: 1, hoa_cau: 1, dia_liet: 1 }, groups: [{ id: 'yeu_lang', count: 24 }, { id: 'thach_ma', count: 6 }] },
  },
  'hon-phien': {
    name: 'Hắc Bào: Hồn Phiên', hint: 'Trỏ chuột vào đám quái rồi bấm Q: phiên cắm xuống, lôi và hoả đánh luân phiên 3 giây.',
    setup: { ...BASE, preset: 'hacBao', isStill: false, groups: [{ id: 'yeu_lang', count: 18 }, { id: 'thach_ma', count: 4 }] },
  },
  'ngu-hanh-phien': {
    name: 'Hắc Bào: Ngũ Hành Phiên', hint: 'Đủ năm hệ sẵn. Trỏ chuột rồi bấm Q: năm phiên năm hệ vây một vùng rồi nổ lần lượt.',
    setup: { ...BASE, preset: 'hacBao', skills: { ngu_kiem: 1, thanh_lien: 1, tich_diet_chi: 1, hoa_cau: 1, dia_liet: 1 }, groups: [{ id: 'yeu_lang', count: 20 }, { id: 'thach_ma', count: 6 }] },
  },
  'bang-kiem': {
    name: 'Bạch Bào: Huyền Băng Kiếm', hint: 'Trỏ chuột về phía quái rồi bấm Q: ba đợt kiếm băng hình quạt, trúng thì chậm và đóng băng.',
    setup: { ...BASE, preset: 'bachBao', isStill: false, groups: [{ id: 'yeu_lang', count: 18 }, { id: 'thach_ma', count: 4 }] },
  },
  'ngu-hanh-kiem': {
    name: 'Bạch Bào: Ngũ Hành Kiếm', hint: 'Đủ năm hệ sẵn. Trỏ chuột rồi bấm Q: năm đợt kiếm, mỗi đợt một hệ.',
    setup: { ...BASE, preset: 'bachBao', skills: { ngu_kiem: 1, thanh_lien: 1, tich_diet_chi: 1, hoa_cau: 1, dia_liet: 1 }, groups: [{ id: 'yeu_lang', count: 20 }, { id: 'thach_ma', count: 6 }] },
  },
  'xem-truoc-the': {
    name: 'Thẻ: xem trước chỉ số', hint: 'Bảng chọn thẻ mở ngay. Rê chuột vào từng thẻ để xem chỉ số hiện tại và sau khi chọn. Phím T để bốc bộ thẻ khác.',
    setup: { ...BASE, hasCard: true, isStill: false, isEndless: false, skills: { ngu_kiem: 2 }, groups: [{ id: 'yeu_lang', count: 8 }] },
  },
  'dan-duoc': {
    name: 'Đan dược: uống trong trận', hint: 'Phím 1 uống Hồi Xuân Đan (khi đã mất máu), 2 Tĩnh Tâm Đan, 3 Cuồng Sát Đan. Mỗi viên một lần mỗi trận, Phòng thử không trừ viên trong ô lưu.',
    setup: { ...BASE, isImmortal: false, isStill: false, skills: { ngu_kiem: 3 }, groups: [{ id: 'yeu_lang', count: 16 }, { id: 'thach_ma', count: 3 }] },
  },
  'co-duyen': {
    name: 'Cơ Duyên: chọn thẻ', hint: 'Bảng Cơ Duyên mở ngay: chọn bằng 1, 2, 3, đổi bằng C. Chọn Khinh Thân rồi bấm Shift liên tục, hoặc Hồi Phong rồi đỡ bằng chuột phải. Phím T để làm lại và thử thẻ khác.',
    setup: { ...BASE, hasBoon: true, isImmortal: false, isStill: false, isEndless: false, skills: { ngu_kiem: 2 }, groups: [{ id: 'yeu_lang', count: 16 }, { id: 'thach_ma', count: 3 }] },
  },
  'co-duyen-tien': {
    name: 'Cơ Duyên: thẻ Tiên', hint: 'Bảng mở ngay với ba thẻ Tiên. Liên Hoàn Bạo: đánh vào giữa đám. Huyết Chú: bấm Q liên tục. Pháp Thiên: đi húc vào bầy sói. Phím T để thử thẻ khác.',
    setup: { ...BASE, hasBoon: 'immortal', isStill: false, isEndless: false, skills: { ngu_kiem: 2 }, groups: [{ id: 'yeu_lang', count: 30 }, { id: 'thach_ma', count: 4 }] },
  },
  'hoa-xa': {
    name: 'Chiêu: Hoả Xà Thuật', hint: 'Trỏ chuột vào đám quái rồi bấm E: rắn lửa phun ba nhịp thành hình quạt, con nào trúng thì cháy tiếp. Phím R là Nhất Kiếm Trảm để so.',
    setup: { ...BASE, loadout: ['fireSnake', 'sword'], groups: [{ id: 'yeu_lang', count: 10 }, { id: 'thach_ma', count: 4 }] },
  },
  'tam-xa': {
    name: 'Công pháp: Tam Xà Bạo', hint: 'Hoả Xà đã tiến hóa: trỏ chuột vào đám quái rồi bấm E. Quạt rộng hơn, sau nhịp cuối ba đầu rắn nổ ở cuối ba làn. Bỏ tình huống này, vào "Chiêu: Hoả Xà Thuật" để so với bản gốc.',
    setup: { ...BASE, isEvolved: true, loadout: ['fireSnake', 'sword'], groups: [{ id: 'yeu_lang', count: 18 }, { id: 'thach_ma', count: 5 }] },
  },
  'bang-lien': {
    name: 'Công pháp: Băng Liên Trận', hint: 'Băng Trùy đã tiến hóa: đứng giữa đám quái rồi bấm E. Vùng rộng hơn, cuối chiêu thêm một đợt gai lớn.',
    setup: { ...BASE, isEvolved: true, loadout: ['iceSpikes', 'fireSnake'], groups: [{ id: 'yeu_lang', count: 18 }, { id: 'thach_ma', count: 5 }] },
  },
  'cuu-dang': {
    name: 'Công pháp: Cửu Đằng Tỏa', hint: 'Thanh Đằng đã tiến hóa: trỏ vào đám quái rồi bấm E. Vùng rộng hơn, cuối chiêu đại đằng trồi ở giữa.',
    setup: { ...BASE, isEvolved: true, loadout: ['vines', 'fireSnake'], groups: [{ id: 'yeu_lang', count: 18 }, { id: 'thach_ma', count: 5 }] },
  },
  'tam-son': {
    name: 'Công pháp: Tam Sơn Ấn', hint: 'Trấn Sơn Ấn đã tiến hóa: trỏ vào đám quái rồi bấm E. Sau ấn chính, hai ấn nhỏ giáng hai bên.',
    setup: { ...BASE, isEvolved: true, loadout: ['mountainSeal', 'iceSpikes'], groups: [{ id: 'yeu_lang', count: 18 }, { id: 'thach_ma', count: 5 }] },
  },
  'kiem-tam-phan': {
    name: 'Công pháp: Kiếm Khí Tam Phân', hint: 'Nhất Kiếm Trảm đã tiến hóa: trỏ vào đám quái rồi bấm E. Thêm hai đường kiếm nhỏ chém chéo hai bên.',
    setup: { ...BASE, isEvolved: true, loadout: ['sword', 'fireSnake'], groups: [{ id: 'yeu_lang', count: 18 }, { id: 'thach_ma', count: 5 }] },
  },
  'bang-truy': {
    name: 'Chiêu: Băng Trùy Thuật', hint: 'Đứng giữa đám quái rồi bấm E: gai băng trồi hai đợt quanh người, quái hiện 2 tầng lạnh và chậm lại. Có Địa Liệt để xem Vỡ băng, phím R là Hoả Xà Thuật.',
    setup: { ...BASE, loadout: ['iceSpikes', 'fireSnake'], skills: { dia_liet: 3 }, isStill: false, groups: [{ id: 'yeu_lang', count: 14 }, { id: 'thach_ma', count: 5 }] },
  },
  'thanh-dang': {
    name: 'Chiêu: Thanh Đằng Thuật', hint: 'Trỏ chuột vào đám quái rồi bấm E: dây leo siết 4 nhịp, cộng 4 tầng độc. Bấm R (Hoả Xà Thuật) ngay sau đó thì Độc bạo. Bỏ chọn "Quái đứng yên" để xem giữ chân 1,2 giây.',
    setup: { ...BASE, loadout: ['vines', 'fireSnake'], groups: [{ id: 'yeu_lang', count: 14 }, { id: 'thach_ma', count: 4 }] },
  },
  'tran-son-an': {
    name: 'Chiêu: Trấn Sơn Ấn', hint: 'Bấm R (Băng Trùy Thuật) cho quái lạnh 2 tầng, rồi trỏ chuột vào chúng và bấm E: ấn đá giáng xuống, làm choáng và Vỡ băng.',
    setup: { ...BASE, loadout: ['mountainSeal', 'iceSpikes'], groups: [{ id: 'thach_ma', count: 7 }, { id: 'yeu_lang', count: 10 }] },
  },
  'tran-hon': {
    name: 'Chiêu: Cửu U Trấn Hồn', hint: 'Trỏ chuột vào giữa bầy rồi bấm E: chín ấn sáng lần lượt, kéo quái vào giữa rồi nổ. Bấm R (Hoả Xà Thuật) ngay sau đó để đánh cả đám vừa gom. Thạch Ma Vương (tinh anh) không bị kéo.',
    setup: { ...BASE, loadout: ['soulSeal', 'fireSnake'], groups: [{ id: 'yeu_lang', count: 22 }, { id: 'thach_ma', count: 4 }, { id: 'thach_vuong', count: 1 }] },
  },
  'thu-hon': {
    name: 'Chiêu: Cửu U Trấn Hồn thu hồn', hint: 'Trỏ chuột vào giữa bầy sói rồi bấm E. Sói chết dưới các nhịp ấn nhả hồn bay vào tâm, hồn cầu lớn dần và cú nổ mạnh thêm. Làm lại bằng phím T.',
    setup: { ...BASE, isEndless: false, loadout: ['soulSeal', 'fireSnake'], groups: [{ id: 'yeu_lang', count: 30 }, { id: 'thach_ma', count: 3 }] },
  },
  'tran-hon-boss': {
    name: 'Cửu U Trấn Hồn gặp Cửu U Yêu Vương', hint: 'Boss hệ Ám nên miễn nhiễm: trúng chiêu E chỉ hiện số 0, và nhãn Miễn nhiễm Ám dưới thanh máu sáng lên.',
    setup: { ...BASE, loadout: ['soulSeal', 'fireSnake'], groups: [{ id: 'cuu_u_yeu_vuong', count: 1 }] },
  },
  'chuong-2': {
    name: 'Chương 2: kháng hệ và né đòn', hint: 'Ải Rời Hằng Nhạc: quái kháng Kim 20% (số màu xám), sợ Hỏa (đau hơn 25%), thỉnh thoảng né đòn và hiện chữ Né. Phím T để làm lại.',
    setup: { ...BASE, stage: 'ha_son', isStill: false, skills: { ngu_kiem: 3, hoa_cau: 3 }, groups: [{ id: 'de_tu', count: 14 }] },
  },
  'trieu-khoi': {
    name: 'Boss Triệu Khôi', hint: 'Ba đòn luân phiên: năm phi kiếm (đỡ hoàn hảo bằng chuột phải thì kiếm bay ngược), mưa kiếm, rồi đâm lao. Phím T để làm lại.',
    setup: { ...BASE, stage: 'ngoai_mon', isStill: false, groups: [{ id: 'trieu_khoi', count: 1 }] },
  },
  'trieu-khoi-2': {
    name: 'Triệu Khôi: Thất Tinh Kiếm Trận', hint: 'Boss đã ở giai đoạn hai, ra Thất Tinh Kiếm Trận trước: bạn bị khoá chân, trời tối, chờ vòng vàng khép rồi mới giơ đỡ. Dịch chuyển chém hai nhát, để lại tàn ảnh.',
    setup: { ...BASE, stage: 'ngoai_mon', isStill: false, bossPhase: 1, groups: [{ id: 'trieu_khoi', count: 1 }] },
  },
  'trieu-khoi-3': {
    name: 'Triệu Khôi: Trấn phù nhập thể', hint: 'Boss vào thẳng giai đoạn ba: sân tối, đất nứt tím, rồi Cự Kiếm Khai Sơn ba nhát. Đứng ngoài vệt đỏ và khe lửa; xong đòn boss kiệt sức. Phím T để làm lại.',
    setup: { ...BASE, stage: 'ngoai_mon', isStill: false, bossPhase: 2, groups: [{ id: 'trieu_khoi', count: 1 }] },
  },
  'dang-le': {
    name: 'Đằng Lệ: roi xương và trận cờ', hint: 'Xích câu kéo bạn lại: lướt để tránh. Roi quét hai nhát rồi bổ dọc, bước ngang ra. Cờ cắm thành vòng nối xích, đừng chạm xích, đánh vỡ một lá để mở đường. Phím T để làm lại.',
    setup: { ...BASE, stage: 'dang_le', isStill: false, isEndless: false, groups: [{ id: 'dang_le', count: 1 }] },
  },
  'dang-le-2': {
    name: 'Đằng Lệ: hút hồn và trời đổ', hint: 'Boss vào thẳng giai đoạn hai: gọi hồn nô rồi hút về, diệt chúng trước khi tới nơi. Sau đó đầu lâu dội từng mảng ô đỏ, đứng vào ô trống, đợt sau ô đổi chỗ.',
    setup: { ...BASE, stage: 'dang_le', isStill: false, isEndless: false, bossPhase: 1, groups: [{ id: 'dang_le', count: 1 }] },
  },
  'dang-le-3': {
    name: 'Đằng Lệ: Vạn Hồn Phiên', hint: 'Boss vào thẳng 30% máu và cắm hồn phiên giữa sân. Chạy theo khe xích hoặc lướt qua, rời vòng đỏ khi quỷ thủ sắp chộp. Khi ba trụ hồn mọc lên, đánh vỡ cả ba rồi đứng trong vòng ngọc. Phím T để làm lại.',
    setup: { ...BASE, stage: 'dang_le', isStill: false, isEndless: false, bossPhase: 2, groups: [{ id: 'dang_le', count: 1 }] },
  },
  'thon-chay': {
    name: 'Thôn cháy: hồn nô đầu đàn', hint: 'Đi quanh thôn đang cháy. Hồn Nô Đầu Đàn phóng ba sợi xích làm chậm, rồi gọi hồn rơi xuống chỗ đứng. Phím T để làm lại.',
    setup: { ...BASE, stage: 'thon_chay', isStill: false, isEndless: false, groups: [{ id: 'hon_no_chua', count: 1 }, { id: 'hon_no', count: 8 }] },
  },
  'cuc-canh': {
    name: 'Cực Cảnh', hint: 'Thanh sát ý đầy sẵn: bấm V. Sát ý nổ, boss khựng 3 giây, rồi 10 giây mạnh và nhanh hơn hẳn. Phím T để làm lại.',
    setup: { ...BASE, stage: 'huyet_cuu', isStill: false, isEndless: false, isCharged: true, skills: { ngu_kiem: 3 }, groups: [{ id: 'dang_hoa_nguyen', count: 1 }] },
  },
  'sat-tu': {
    name: 'Cực Cảnh: sét Tử', hint: 'Bấm V: tối đa 3 tia sét đỏ, mỗi tia đi lần lượt qua 10 quái con và giết chúng. Thạch Ma (hạng tinh anh) không bị đánh. Phím T để làm lại.',
    setup: { ...BASE, stage: 'huyet_cuu', isStill: false, isEndless: false, isCharged: true, groups: [{ id: 'yeu_lang', count: 40 }, { id: 'thach_ma', count: 3 }] },
  },
  'tinh-anh-cuoi': {
    name: 'Tinh anh cuối', hint: 'Chu Vương bản tinh anh cuối: trâu, đau, nhanh hơn và hồi đòn sớm hơn, thỉnh thoảng hiện chữ né (5%). Máu cạn thì đầy lại. Phím T để làm lại.',
    setup: { ...BASE, stage: 'duong_nui', isStill: false, isEndless: true, isFinale: true, skills: { ngu_kiem: 5, hoa_cau: 4, tich_diet_chi: 3 }, groups: [{ id: 'chu_vuong', count: 1 }] },
  },
  'truy-na': {
    name: 'Truy nã', hint: 'Thanh Truy nã đầy sẵn: chờ 5 giây, 2 thủ lĩnh truy sát và 6 gia tướng kéo tới. Hạ cả 2 thủ lĩnh để xem bảng thưởng (Phòng thử không cất thưởng). Phím T để làm lại.',
    setup: { ...BASE, stage: 'truy_sat', isStill: false, isEndless: false, isWanted: true, skills: { ngu_kiem: 5, thien_loi: 3 }, groups: [] },
  },
  'bach-phat': {
    name: 'Bạch phát', hint: 'Vương Lâm tóc bạc ở ải 8: đánh thường ba nhịp (điểm chỉ, chưởng, đại ấn), đỡ và tung chiêu để xem hình.',
    setup: { ...BASE, stage: 'huyet_cuu', isStill: false, isEndless: false, isWhiteHair: true, skills: { ngu_kiem: 3 }, groups: [{ id: 'gia_tuong', count: 4 }] },
  },
  'dang-hoa': {
    name: 'Đằng Hoá Nguyên: chưởng, phiên, xích, vòng hồn', hint: 'Cửu U Chưởng: chạy khỏi vòng đỏ rồi lướt qua sóng. Hồn Phiên: sang nửa bên kia. Xích hồn: đứng giữa hai tia. Vòng hồn: lách qua khe. Phím T để làm lại.',
    setup: { ...BASE, stage: 'huyet_cuu', isStill: false, isEndless: false, groups: [{ id: 'dang_hoa_nguyen', count: 1 }] },
  },
  'dang-hoa-2': {
    name: 'Đằng Hoá Nguyên: Che Trời', hint: 'Bàn tay khổng lồ đổ xuống theo ô bàn cờ, mỗi đợt đổi ô: thấy vòng đỏ thì bước sang ô trống.',
    setup: { ...BASE, stage: 'huyet_cuu', isStill: false, isEndless: false, bossPhase: 1, groups: [{ id: 'dang_hoa_nguyen', count: 1 }] },
  },
  'dang-hoa-3': {
    name: 'Đằng Hoá Nguyên: Vạn Hồn Thiên La', hint: 'Né xích quay và quỷ thủ, phá hết trụ hồn rồi đứng vào vòng xanh trước khi cờ nổ, hoặc đỡ đúng lúc vòng vàng khép.',
    setup: { ...BASE, stage: 'huyet_cuu', isStill: false, isEndless: false, bossPhase: 2, groups: [{ id: 'dang_hoa_nguyen', count: 1 }] },
  },
  'thon-hon': {
    name: 'Thôn Hồn Thú: hút, vòng hồn, tia, cọc đá', hint: 'Hút: chạy ra khỏi vòng đỏ, rồi đi vòng tới khe của sóng chấn động. Vòng hồn: lách qua khe. Tia Phệ Hồn: chạy vòng, lướt hoặc giữ đỡ tới hết. Cọc đá: đứng giữa hai vạch đỏ. Phím T để làm lại.',
    setup: { ...BASE, stage: 'quyet_minh', isStill: false, isEndless: false, groups: [{ id: 'thon_hon_thu', count: 1 }, { id: 'yeu_lang', count: 6 }] },
  },
  'thon-hon-2': {
    name: 'Thôn Hồn Thú: miệng khổng lồ và lặn đất', hint: 'Boss vào thẳng giai đoạn hai: miệng khổng lồ há giữa sân hút bạn, chạy ngược ra và né đá rơi. Sau đó nó lặn đất, thấy vòng đỏ thì bước ra.',
    setup: { ...BASE, stage: 'quyet_minh', isStill: false, isEndless: false, bossPhase: 1, groups: [{ id: 'thon_hon_thu', count: 1 }] },
  },
  'khac-che': {
    name: 'Khắc chế', hint: 'Hoả Cầu Thuật khắc Yêu Lang (Kim): số màu hồng, cao hơn 25%. Lên Âm Hồn (Thủy) thì số màu xám, thấp hơn 15%.',
    setup: { ...BASE, skills: { hoa_cau: 3 }, groups: [{ id: 'yeu_lang', count: 5 }, { id: 'am_hon', count: 5 }, { id: 'thach_ma', count: 2 }] },
  },
  'pha-giap': {
    name: 'Kim: phá giáp', hint: 'Mỗi lần trúng Ngự Kiếm Thuật thêm một tầng, số trên khiên nứt lên tới 5. Mỗi tầng nhận thêm 3% từ mọi đòn, 4 giây không trúng thì hết.',
    setup: { ...BASE, skills: { ngu_kiem: 4 }, groups: [{ id: 'yeu_lang', count: 6 }, { id: 'thach_ma', count: 3 }] },
  },
  doc: {
    name: 'Mộc: độc', hint: 'Mỗi lần trúng Thanh Liên Trận thêm một tầng độc, số trên đầu lên tới 5. Càng nhiều tầng mất máu càng nhanh.',
    setup: { ...BASE, skills: { thanh_lien: 5 }, groups: [{ id: 'yeu_lang', count: 6 }, { id: 'thach_ma', count: 3 }] },
  },
  choang: {
    name: 'Thổ: choáng', hint: 'Quái đang chạy tới mà trúng Địa Liệt thì khựng lại, có biểu tượng sao trên đầu. Thạch Vương (tinh anh) không bị.',
    setup: { ...BASE, skills: { dia_liet: 5 }, isStill: false, groups: [{ id: 'yeu_lang', count: 10 }, { id: 'thach_ma', count: 3 }, { id: 'thach_vuong', count: 1 }] },
  },
  'trung-doc': {
    name: 'Mình trúng độc', hint: 'Để Độc Chu phun trúng: cầu máu hoá xanh và có dòng nhắc. Nhấn Shift để lướt là hết độc.',
    setup: { ...BASE, isStill: false, groups: [{ id: 'doc_chu', count: 6 }] },
  },
  'thieu-dot': {
    name: 'Hỏa: thiêu đốt', hint: 'Quái trúng Hoả Cầu Thuật thì có biểu tượng lửa trên đầu và mất máu dần trong 2 giây, vẫn đi bình thường.',
    setup: { ...BASE, skills: { hoa_cau: 3 }, groups: [{ id: 'yeu_lang', count: 6 }, { id: 'thach_ma', count: 2 }] },
  },
  'dong-bang': {
    name: 'Thủy: đóng băng', hint: 'Trúng Huyễn Âm Chỉ lần 1, 2 thì hiện số tầng lạnh, lần 3 thì bị khối băng bọc lại.',
    setup: { ...BASE, skills: { tich_diet_chi: 3 }, groups: [{ id: 'yeu_lang', count: 6 }, { id: 'am_hon', count: 6 }] },
  },
  'doc-bao': {
    name: 'Độc gặp Hỏa: Độc bạo', hint: 'Thanh Liên Trận và Luyện Hồn cộng độc, đủ 3 tầng mà trúng Hoả Cầu hoặc Hoả Luân thì nổ vòng xanh, đau cả đám.',
    setup: { ...BASE, skills: { thanh_lien: 5, luyen_hon: 4, hoa_cau: 3, phong_luan: 3 }, groups: [{ id: 'thach_ma', count: 9 }, { id: 'yeu_lang', count: 8 }] },
  },
  'vo-bang': {
    name: 'Lạnh gặp Thổ: Vỡ băng', hint: 'Huyễn Âm Chỉ làm lạnh, từ tầng 2 mà trúng Địa Liệt thì băng vỡ, hiện thêm một số sát thương.',
    setup: { ...BASE, skills: { tich_diet_chi: 5, dia_liet: 5 }, groups: [{ id: 'thach_ma', count: 9 }, { id: 'yeu_lang', count: 6 }] },
  },
  'hoa-thuy': {
    name: 'Hỏa và Thủy, quái đuổi theo', hint: 'So quái lạnh, quái cháy và quái thường trong lúc chúng chạy.',
    setup: { ...BASE, skills: { hoa_cau: 3, phong_luan: 3, tich_diet_chi: 4 }, isStill: false, groups: [{ id: 'yeu_lang', count: 15 }, { id: 'am_hon', count: 25 }, { id: 'thach_ma', count: 3 }] },
  },
  'tinh-anh': {
    name: 'Tinh anh', hint: 'Tinh anh chậm dần nhưng không bao giờ bị đóng băng.',
    setup: { ...BASE, skills: { phong_luan: 3, tich_diet_chi: 5 }, isStill: false, groups: [{ id: 'lang_vuong', count: 1 }] },
  },
  'giao-long': {
    name: 'Boss rồng', hint: 'Rồng hệ Mộc và Lôi: kiếm (Kim) ra số hồng, Thiên Lôi Phù bị miễn nhiễm. Hiệu ứng nó đang dính hiện ở góc phải dưới thanh máu.',
    setup: { ...BASE, skills: { ngu_kiem: 4, hoa_cau: 4, thien_loi: 3 }, isStill: false, groups: [{ id: 'thanh_moc_giao_long', count: 1 }] },
  },
  'dong-quai': {
    name: 'Sân kín quái', hint: 'Xem có rối mắt hoặc khựng hình không.',
    setup: {
      ...BASE, isStill: false, skills: Object.fromEntries(SKILL_IDS.map((id) => [id, SKILLS[id].levels.length])),
      groups: [{ id: 'am_hon', count: 150 }, { id: 'yeu_lang', count: 90 }, { id: 'thach_ma', count: 10 }],
    },
  },
  'tam-ma': {
    name: 'Tâm ma (bản thử)', hint: 'Trận một đối một với bóng đen của Vương Lâm trên sân Tâm Hải, dùng skin và hai chiêu của ô lưu đang chọn.',
    setup: { ...BASE, isDuel: true },
  },
  'quai-con': {
    name: 'Kỹ năng mới của quái con', hint: 'Bảy loại quái con, mỗi con chỉ còn đòn mới: hoả vũ, thủy hoàn, húc đá, xoay chuỳ (đứng gần Khôi lỗi), kiếm khí, xuyên tâm tiễn, lôi phù. Phím T để làm lại.',
    setup: {
      ...BASE, isStill: false,
      groups: ['quy_hoa', 'thuy_linh', 'thach_ma', 'khoi_loi', 'de_tu', 'no_khoi', 'phu_de_tu'].map((id) => ({ id: id as EnemyId, count: 2 })),
    },
  },
  'quai-con-2': {
    name: 'Kỹ năng mới của quái con, đợt 2', hint: 'Âm Hồn phát sáng thì tự nổ khi tới gần (giết trước thì không nổ), Yêu Lang vồ hai lần, Độc Chu phun vũng độc. Phím T để làm lại.',
    setup: {
      ...BASE, isStill: false,
      groups: [{ id: 'am_hon', count: 18 }, { id: 'yeu_lang', count: 3 }, { id: 'doc_chu', count: 3 }],
    },
  },
  'quai-c2': {
    name: 'Quái con Chương 2', hint: 'Mười một con mới: xiềng làm chậm, đao quay về, thương và lưới, trận bùa, tên liên châu, chuỳ xích, vệt máu, vũng độc, rắn sương, oán hỏa bổ nhào, gai xương. Phím T để làm lại.',
    setup: {
      ...BASE, isStill: false,
      groups: ['hon_no', 'tan_tu_cuop', 'gia_tuong', 'phu_su', 'no_thu', 'thiet_khoi', 'huyet_lang', 'chuong_thiem', 'vu_xa', 'oan_hoa', 'cot_ma'].map((id) => ({ id: id as EnemyId, count: 1 })),
    },
  },
  'bang-tab': {
    name: 'Bảng Tab', hint: 'Bấm Tab: đủ năm hệ nên Ngũ Hành Đại Trận đang bật. Đổi trang bằng ← →. Dòng bộ trang bị lấy theo đồ đang mặc trong ô lưu.',
    setup: { ...BASE, skills: { ngu_kiem: 4, thanh_lien: 6, hoa_cau: 3, dia_liet: 2, tich_diet_chi: 2, kiem_tran: 1 }, groups: [{ id: 'yeu_lang', count: 6 }] },
  },
  'tu-do': { name: 'Sân trống', hint: 'Tự chọn kỹ năng và thả quái.', setup: BASE },
} as const satisfies Readonly<Record<string, TestScene>>;

export type TestSceneId = keyof typeof TEST_SCENES;
export const TEST_SCENE_IDS = Object.keys(TEST_SCENES) as TestSceneId[];

/** Địa chỉ của một tình huống, và mã đọc từ địa chỉ. Mã lạ thì mở sân trống. Null là không vào Phòng thử. */
export const hashOf = (id: TestSceneId): string => `#thu/${id}`;
export function sceneFrom(hash: string): TestSceneId | null {
  const match = /^#\/?thu(?:\/([\w-]*))?$/.exec(hash);
  if (!match) return null;
  return TEST_SCENE_IDS.find((id) => id === match[1]) ?? 'tu-do';
}
