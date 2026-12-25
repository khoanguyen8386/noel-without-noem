/**
 * ============================================================
 * CENTRALIZED CHRISTMAS GIFT CONFIGURATION
 * ============================================================
 * Chỉnh sửa tên, lời chúc, lời thoại Cún, cơn gió thì thầm,
 * ảnh ghép người ấy (PNG tách nền) và 3 phần thưởng ngay tại đây.
 */

export const giftConfig = {
  // Thông tin cặp đôi
  recipientName: 'Min Chou',
  senderName: 'Anh',
  year: 2026,
  eventDate: '25/12/2026',
  voucherCodePrefix: 'NOEL-CHOU-2026',

  // Đường dẫn ảnh PNG trong suốt của người gửi (Remote Couple Mode)
  // Nếu chưa có hoặc xóa file này, app tự dùng nhân vật pixel mặc định cầm nửa trái tim!
  remotePartnerImage: './assets/images/partner-cutout.png',

  // Cấu hình âm thanh 3 kênh (BGM 8-bit, Giọng nói cá nhân & SFX)
  audio: {
    bgmPath: './assets/audio/christmas-8bit-bgm.mp3',
    bgmVolume: 0.38,
    bgmDuckedVolume: 0.10,
    voiceNotePath: './assets/audio/voice-note.mp3',
    voiceVolume: 1.0,
    voiceSubtitle: 'Anh iu Minh Châu nhiều lắm, mãi là em bé của a ❤️',
    autoPlayVoiceOnLetterEnd: true,
  },

  // Cấu hình Mascot Cún Shiba Inu pixel
  mascot: {
    name: 'Cún',
    wearSantaHat: true,
    // Các câu nói ngẫu nhiên hiển thị ở bóng thoại mỗi 8–12 giây hoặc khi chạm vào Cún
    quotes: [
      'Cún chúc dợ a luôn vui nha! 🐾💕',
      'Cún iu Chou nhiều lắm luôn ó! ❤️',
      'Chúc e 1 ngày tốt lành và thật ấm áp nhé ✨',
      'Giáng sinh an lành nha công chúa của a 🎄',
      'Trời lạnh nhớ mặc ấm, có Cún ở đây sưởi ấm cho e nè 🧣',
      'Chạm vào Cún nữa đi, Cún còn nhiều lời thương lắm á! 🐶',
    ],
    // Phản hồi nhanh cho khung Mini-Chat của Cún
    quickReplies: [
      {
        id: 'compliment',
        prompt: 'Cún ơi khen em đi',
        reply: 'Gâu gâu! Min Chou xinh xắn nhất lâu đài tuyết, cười lên là tuyết cũng phải tan chảy lun ó! ✨💖',
        mood: 'blush',
      },
      {
        id: 'how-much',
        prompt: 'Cún yêu em cỡ nào?',
        reply: 'Yêu to hơn cái lâu đài tuyết phía sau, nhiều hơn tất cả bông tuyết rơi hôm nay cộng lại nè! ❄️❤️',
        mood: 'happy',
      },
      {
        id: 'secret',
        prompt: 'Bí mật Giáng sinh',
        reply: 'Suỵt! Ở mục Bốc thăm á, phần thưởng nào cũng là của dợ a hết đó, mở đủ là hiểu liền nha! 🎁🤫',
        mood: 'celebrate',
      },
      {
        id: 'guide',
        prompt: 'Cún hướng dẫn em với',
        reply: 'Dễ lắm nè: Thổi bay tuyết → Xoa ấm hộp đường → Đọc thư → Chụp Photobooth đôi → Bốc thăm quà! 🐾',
        mood: 'cheer',
      },
    ],
    // Câu nói tự động phản ứng theo từng màn / sự kiện gió
    stageHints: {
      INTRO: 'Chạm nút mở quà phía trên đi dợ a ơi! 🎄🐾',
      BLIZZARD: 'Áaaa bão tuyết ập tới rồi!! Lạnh run lun á! ❄️🥶',
      BLOW: 'Phù phù! Thổi mạnh vào mic hoặc nhấn giữ nút thổi hộ nhé! 🌬️',
      MELT: 'Xoa tay thật ấm lên hộp kẹo đường để làm tan chảy nha! ✨',
      LETTER: 'Ước gì Cún cũng được đọc thư tình ngọt ngào như zị! 💌',
      CASTLE: 'Woa!! Bước vào bên trong Lâu Đài Tuyết ngắm kỷ niệm của hai đứa kìa! 🏰✨',
      CASTLE_FINALE: 'Yayyy! Tết này về Nha Trang đi chơi thả ga cùng dợ iu rùi!! 🌊🧧🐾',
      PHOTOBOOTH: 'Tạo dáng dễ thương lên nào! Cún canh góc đẹp cho e nè 📸',
      LUCKYDRAW: 'Chọn 1 hộp quà đi nào, hộp nào cũng có bất ngờ to bự á! 🎁',
      WIND_FROST: 'Brrrr gió tuyết thổi qua mang lời thương kìa Chou ơi! ❄️💙',
      WIND_WARM: 'Ôi cơn gió ấm áp quá chừng, mặt Cún đỏ hết rùi nè! ❤️🔥',
    },
  },

  // Cấu hình 2 cơn gió thì thầm ngẫu nhiên trên bầu trời
  windWhispers: {
    // Khoảng thời gian ngẫu nhiên giữa 2 lần gió thổi qua (mili-giây)
    intervalMs: {
      min: 14000,
      max: 24000,
    },
    frostWind: {
      type: 'frost',
      label: 'Cơn gió giá tuyết',
      text: 'anh iu Min Chou nhiều lắm',
      holdMs: 3800,
    },
    warmWind: {
      type: 'warm',
      label: 'Cơn gió nóng iu thương',
      text: 'em mãi là cục cưng của a, đừng giận a nữa nhé.',
      holdMs: 4200,
    },
  },

  // Nội dung lá thư Giáng Sinh
  letterTitle: 'Gửi Min Chou — Công Chúa Tuyết Nhỏ Của Anh 💌',
  letterBody: [
    'Chào em bé Min Chou của anh,',
    'Giáng Sinh năm nay trời lạnh hơn một chút, nhưng chỉ cần nghĩ đến em là lòng anh lại ấm như có cả lò sưởi mùa đông bên cạnh vậy.',
    'Cảm ơn em đã kiên nhẫn thổi bay cơn bão tuyết nghịch ngợm và dùng hơi ấm đôi tay nhỏ làm tan chảy hộp kẹo đường này. Cũng giống như cách em luôn bước đến, làm dịu đi những ngày mệt mỏi và mang lại thật nhiều tiếng cười cho anh.',
    'Anh biết đôi khi anh còn vụng về, còn làm cục cưng của anh buồn hay giận dỗi chút xíu. Mong rằng trong mùa Noel này và thật nhiều mùa tuyết rơi sau nữa, anh vẫn luôn được nắm tay em, lắng nghe em, nhường nhịn em và thương em ngày càng nhiều hơn.',
    'Chúc Min Chou của anh một Giáng Sinh thật ngọt ngào, bình an, lúc nào cũng rạng rỡ như những bông tuyết hồng lấp lánh ngoài kia nha!',
  ],
  letterSignOff: 'Thương em nhất trên đời,\nAnh của Min Chou ❤️',

  // 3 phần thưởng mặc định trong mục Bốc thăm trúng thưởng
  prizes: [
    {
      id: 'cash-100',
      title: '100 tiền',
      description: 'Lì xì nóng hổi 100 tiền chuyển khoản hoặc đưa tận tay ngay lập tức!',
      code: 'NOEL-CHOU-2026-01',
      icon: 'giftBox',
      accent: '#E63946',
    },
    {
      id: 'tet-date',
      title: 'Đi chơi ngày Tết với em',
      description: 'Tấm vé đặc quyền đi chơi ngày Tết trọn gói theo mọi lịch trình em thích!',
      code: 'NOEL-CHOU-2026-02',
      icon: 'sleigh',
      accent: '#D97706',
    },
    {
      id: 'always-listen',
      title: 'Luôn lắng nghe, nhường nhịn emm',
      description: 'Cam kết vô thời hạn: luôn kiên nhẫn lắng nghe, dỗ dành và nhường nhịn emm!',
      code: 'NOEL-CHOU-2026-03',
      icon: 'santaHat',
      accent: '#D63384',
    },
  ],

  // Các nhãn khung Photobooth
  photoboothFrames: [
    { id: 'pinkPolka', name: 'Pink Polka Snow', shortName: 'Chấm bi hồng' },
    { id: 'snowCastle', name: 'Snow Castle Cream', shortName: 'Lâu đài tuyết' },
    { id: 'candyMint', name: 'Candy Cane Mint', shortName: 'Kẹo bạc hà' },
    { id: 'holidayStickers', name: 'Pixel Holiday Stickers', shortName: 'Sticker Noel' },
  ],

  // Khám phá Bên Trong Lâu Đài Tuyết (Hành lang 8 ảnh kỷ niệm + Phòng bí mật Nha Trang Tết)
  // Thay ảnh tại ./assets/images/castle/memory-1.jpg .. memory-8.jpg và sửa caption ngay bên dưới.
  castleExplore: {
    gateLabel: '🚪 Khám phá lâu đài',
    hallTitle: 'Bên Trong Lâu Đài Tuyết',
    hallSubtitle: 'Hành lang lưu giữ những khoảnh khắc thương nhất của tụi mình ✨',
    photos: [
      {
        src: './assets/images/castle/memory-1.jpg',
        title: 'Kỷ niệm #1 — Gần nhau thêm chút xíu',
        caption: 'Nụ cười tít mắt siêu đáng yêu của em bé bên cạnh anh nè 💖',
        date: '2026',
      },
      {
        src: './assets/images/castle/memory-2.jpg',
        title: 'Kỷ niệm #2 — Sợi dây chuyền nhỏ & má phúng phính',
        caption: 'Đôi môi chu ra hờn dỗi mà nhìn cưng muốn xỉu luôn ó ✨',
        date: '2026',
      },
      {
        src: './assets/images/castle/memory-3.jpg',
        title: 'Kỷ niệm #3 — Bữa lẩu ấm áp & vòng tay đôi',
        caption: 'Có đồ ăn ngon, có vòng tay đôi và có em đối diện là đủ vui cả ngày 🍲❤️',
        date: '2026',
      },
      {
        src: './assets/images/castle/memory-4.jpg',
        title: 'Kỷ niệm #4 — Áo dài dịu dàng bên hồ sen',
        caption: 'Nắm chặt tay nhau chụp tấm ảnh kỷ niệm đẹp như phim luôn nè 🌸',
        date: '2026',
      },
      {
        src: './assets/images/castle/memory-5.jpg',
        title: 'Kỷ niệm #5 — Photobooth đôi siêu lầy',
        caption: 'Từ làm mặt ngầu, chu mỏ đến hôn má — khung nào cũng tràn ngập tim! 📸💋',
        date: '2026',
      },
      {
        src: './assets/images/castle/memory-6.jpg',
        title: 'Kỷ niệm #6 — Cười híp cả mắt',
        caption: 'Những ngày mặc đồng phục bình dị nhưng chỉ cần ở cạnh nhau là rạng rỡ nhất 💙',
        date: '2026',
      },
      {
        src: './assets/images/castle/memory-7.jpg',
        title: 'Kỷ niệm #7 — Dạo bước bờ biển Nha Trang',
        caption: 'Tấm áo dài vàng bay tung tăng bên anh trên con đường biển quen thuộc 🌊',
        date: 'Nha Trang',
      },
      {
        src: './assets/images/castle/memory-8.jpg',
        title: 'Kỷ niệm #8 — Tự hào cùng nhau cầm giấy khen',
        caption: 'Chặng đường nào cũng có nhau đồng hành, cùng cố gắng và tự hào về nhau nha! 🏆✨',
        date: 'Nha Trang',
      },
    ],
    finale: {
      badge: '👑 CĂN PHÒNG BÍ MẬT CUỐI LÂU ĐÀI',
      title: 'Lời Hứa Tết Này Ở Nha Trang 🌊🌸',
      destinationTag: 'NHA TRANG • HẸN TẾT SUM VẦY',
      paragraphs: [
        'Cảm ơn em đã đi hết hành lang kỷ niệm bên trong Lâu Đài Tuyết cùng anh. Giữa bao nhiêu tấm hình, điều anh thích nhất vẫn luôn là ánh mắt em cười khi tụi mình ở cạnh nhau.',
        'Giáng Sinh này tụi mình tạm xa nhau một chút, nhưng anh hứa Tết này về Nha Trang, anh sẽ dắt em bé đi dạo lại con đường biển lộng gió, ăn tất cả những món ngon em thích và bù lại thật nhiều cái ôm ấm áp nha!',
        'Cứ giữ thật kỹ tấm vé hẹn Tết này nhé — chỉ cần em gọi, anh luôn sẵn sàng lắng nghe, nhường nhịn và đi khắp Nha Trang cùng emm! ❤️',
      ],
      stampText: 'CAM KẾT CHẮC CHẮN 100% ✓',
      ticketCode: 'TET-NHATRANG-CHOU-2027',
    },
  },
};
