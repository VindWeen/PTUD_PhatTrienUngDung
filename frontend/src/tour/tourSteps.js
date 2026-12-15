export const PAGE_TOUR_LABELS = {
  dashboard: 'Trang chủ',
  achievements: 'Kho thành tích',
  'discovery-personal': 'Đối chiếu quy chế (Cá nhân)',
  'discovery-org': 'Đối chiếu quy chế (Tổ chức)',
  goals: 'Mục tiêu & KPI',
  'regulations-list': 'Kho quy chế',
  'regulations-detail': 'Chi tiết quy chế',
  'profile-personal': 'Hồ sơ cá nhân',
  'profile-cv': 'CV cá nhân',
  'profile-security': 'Bảo mật tài khoản',
  reports: 'Thống kê & Báo cáo',
  'organizations-list': 'Danh sách tổ chức',
  'organizations-detail': 'Không gian làm việc tổ chức',
  admin: 'Quản trị hệ thống',
};

export function resolvePageTourKey(pathname = '', search = '', domHints = {}) {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/me/dashboard' || path === '/') return 'dashboard';
  if (path === '/achievements') return 'achievements';
  if (path === '/me/ai-forecast') {
    return domHints.discoveryScope === 'organization' ? 'discovery-org' : 'discovery-personal';
  }
  if (path === '/kpi') return 'goals';
  if (/^\/regulations\/[^/]+$/.test(path)) return 'regulations-detail';
  if (path === '/regulations') return 'regulations-list';
  if (path === '/me/profile') {
    const tab = new URLSearchParams(search).get('tab');
    if (tab === 'cv') return 'profile-cv';
    if (tab === 'security') return 'profile-security';
    return 'profile-personal';
  }
  if (path === '/reports') return 'reports';
  if (path === '/organizations') {
    const orgId = new URLSearchParams(search).get('organization');
    return orgId ? 'organizations-detail' : 'organizations-list';
  }
  if (path === '/admin') return 'admin';
  return 'dashboard';
}

export function getOverviewSteps({ isAdmin = false, isMobile = false } = {}) {
  return [
    {
      popover: {
        title: 'Chào mừng đến với LHU Vault',
        description:
          'Hệ thống giúp bạn lưu trữ thành tích & minh chứng, đối chiếu quy chế tự động bằng AI, theo dõi mục tiêu KPI và xuất CV công khai.',
      },
    },
    {
      element: isMobile ? '[data-tour="nav-mobile"]' : '[data-tour="nav-sidebar"]',
      popover: {
        title: 'Thanh điều hướng chính',
        description: isAdmin
          ? 'Truy cập nhanh 8 phân hệ cốt lõi và mục Quản trị hệ thống dành riêng cho quản trị viên.'
          : 'Truy cập nhanh tất cả phân hệ: Kho thành tích, Mục tiêu, Đối chiếu quy chế, Kho quy chế, Báo cáo và Tổ chức.',
        side: isMobile ? 'top' : 'right',
        align: 'start',
      },
    },
    {
      element: '[data-tour="topbar-search"]',
      popover: {
        title: 'Tìm kiếm toàn hệ thống',
        description:
          'Gõ từ khóa để tìm nhanh thành tích, mục tiêu, quy chế, tổ chức hoặc nhảy thẳng tới bất kỳ trang nào.',
        side: 'bottom',
        align: 'start',
      },
    },
    {
      element: '[data-tour="topbar-actions"]',
      popover: {
        title: 'Thông báo, Giao diện & Hướng dẫn',
        description:
          'Xem thông báo kết quả đối chiếu, bật/tắt chế độ Sáng–Tối và bấm biểu tượng ? bất cứ lúc nào để mở lại hướng dẫn.',
        side: 'bottom',
        align: 'end',
      },
    },
    {
      element: '[data-tour="dash-summary"]',
      popover: {
        title: 'Tổng quan hồ sơ',
        description:
          'Theo dõi nhanh tổng số thành tích & minh chứng, mục tiêu đang theo dõi và lượt đối chiếu quy chế của bạn.',
        side: isMobile ? 'top' : 'left',
        align: isMobile ? 'center' : 'start',
      },
    },
    {
      element: isMobile ? '[data-tour="dash-shortcuts"] .dash-shortcut-card:first-child' : '[data-tour="dash-shortcuts"]',
      popover: {
        title: '4 Lối tắt thao tác nhanh',
        description:
          'Truy cập 1 chạm vào Kho thành tích, Đối chiếu quy chế, CV cá nhân và Mục tiêu.',
        side: isMobile ? 'bottom' : 'top',
        align: 'center',
      },
    },
    {
      element: isMobile ? '[data-tour="dash-calendar"] .dash-section-head' : '[data-tour="dash-calendar"]',
      popover: {
        title: 'Lịch cá nhân & Nhắc việc',
        description:
          'Bấm vào một ngày bất kỳ để thêm sự kiện, ghi chú hạn nộp hồ sơ và đặt giờ nhắc nhở trực tiếp trên trang chủ.',
        side: isMobile ? 'bottom' : 'right',
        align: isMobile ? 'center' : 'start',
      },
    },
    {
      element: isMobile ? '[data-tour="dash-goals"] .dash-section-head' : '[data-tour="dash-goals"]',
      popover: {
        title: 'Lộ trình mục tiêu',
        description:
          'Theo dõi tiến độ từng KPI cá nhân hoặc các mục tiêu được tạo tự động từ tiêu chí còn thiếu của quy chế.',
        side: isMobile ? 'bottom' : 'left',
        align: isMobile ? 'center' : 'start',
      },
    },
  ];
}

export function getDemoFlowSteps({ canCheckOrg = false } = {}) {
  return [
    {
      route: '/me/dashboard',
      element: '[data-tour="dash-summary"]',
      fallbackElement: '[data-tour="dash-shortcuts"]',
      popover: {
        title: '1/7 · Trang chủ & Tổng quan hồ sơ',
        description:
          'Điểm khởi đầu hiển thị chỉ số thành tích, mục tiêu KPI, lượt đối chiếu quy chế cùng Lịch nhắc việc cá nhân.',
        side: 'left',
      },
    },
    {
      route: '/achievements',
      element: '[data-tour="achievements-add"]',
      fallbackElement: '[data-tour="achievements-list"]',
      popover: {
        title: '2/7 · Kho thành tích & Minh chứng',
        description:
          'Lưu thành tích & minh chứng. Hỗ trợ AI trích xuất tự động từ 1 tệp PDF/ảnh hoặc nhập hàng loạt tối đa 30 tệp cùng lúc.',
        side: 'bottom',
      },
    },
    {
      route: '/regulations',
      element: '[data-tour="regulations-add"]',
      fallbackElement: '[data-tour="regulations-tabs"]',
      popover: {
        title: '3/7 · Kho quy chế & AI tách đa danh hiệu',
        description:
          'Tra cứu quy chế Trường/Khoa/Cá nhân. Người quản lý có thể thả file PDF/DOCX để AI tự tách thành từng danh hiệu & tiêu chí.',
        side: 'bottom',
      },
    },
    {
      route: '/me/ai-forecast',
      element: '[data-tour="discovery-evaluate"]',
      fallbackElement: '[data-tour="discovery-sidebar"]',
      popover: {
        title: '4/7 · Đối chiếu quy chế & Xuất ZIP',
        description: canCheckOrg
          ? 'Chấm hồ sơ bằng bộ tiêu chí chuẩn và AI đọc trực tiếp, xuất bộ minh chứng ZIP, hoặc chuyển sang tab Tổ chức để quét hàng loạt.'
          : 'Chấm hồ sơ bằng bộ tiêu chí chuẩn kết hợp AI đọc trực tiếp, xem tiêu chí đạt/thiếu và tải trọn bộ minh chứng (ZIP).',
        side: 'bottom',
      },
    },
    {
      route: '/kpi',
      element: '[data-tour="goals-add"]',
      fallbackElement: '[data-tour="goals-list"]',
      popover: {
        title: '5/7 · Mục tiêu & Lộ trình KPI',
        description:
          'Tạo nhanh từ 5 mẫu mục tiêu giảng viên hoặc đồng bộ tự động từ các tiêu chí còn thiếu sau khi đối chiếu quy chế.',
        side: 'bottom',
      },
    },
    {
      route: '/me/profile?tab=cv',
      element: '[data-tour="cv-preview"]',
      fallbackElement: '[data-tour="profile-tabs"]',
      popover: {
        title: '6/7 · CV trực tuyến & Mã QR',
        description:
          'Chọn 6 mẫu CV thiết kế sẵn, kéo thả bố cục, bổ sung thông tin trực tiếp, xuất PDF và chia sẻ mã QR.',
        side: 'left',
      },
    },
    {
      route: '/reports',
      element: '[data-tour="reports-kpis"]',
      fallbackElement: '[data-tour="reports-root"]',
      popover: {
        title: '7/7 · Thống kê & Báo cáo',
        description:
          'Tổng hợp trực quan phân bố thành tích theo năm, nhóm phân loại và tỷ lệ hồ sơ đã đính kèm minh chứng.',
        side: 'bottom',
      },
    },
  ];
}

export const PAGE_TOURS = {
  dashboard: [
    {
      element: '[data-tour="dash-summary"]',
      popover: {
        title: 'Tổng quan hồ sơ',
        description: 'Hiển thị nhanh số lượng thành tích, mục tiêu đang chạy và lượt đối chiếu quy chế.',
        side: 'left',
      },
    },
    {
      element: '[data-tour="dash-shortcuts"]',
      popover: {
        title: '4 Lối tắt thao tác nhanh',
        description: 'Chuyển thẳng tới Kho thành tích, Đối chiếu quy chế, CV cá nhân hoặc Mục tiêu.',
        side: 'top',
      },
    },
    {
      element: '[data-tour="dash-calendar"]',
      popover: {
        title: 'Lịch cá nhân (Popup sự kiện)',
        description: 'Bấm vào một ngày bất kỳ trên lịch để mở popup thêm/sửa sự kiện và đặt nhắc nhở.',
        side: 'right',
      },
    },
    {
      element: '[data-tour="dash-goals"]',
      popover: {
        title: 'Lộ trình mục tiêu',
        description: 'Theo dõi % hoàn thành các mục tiêu KPI gần nhất hoặc bấm + để tạo mới.',
        side: 'left',
      },
    },
    {
      element: '[data-tour="topbar-search"]',
      popover: {
        title: 'Tìm kiếm toàn hệ thống',
        description: 'Tìm kiếm tức thời thành tích, mục tiêu, quy chế, tổ chức và điều hướng nhanh.',
        side: 'bottom',
      },
    },
  ],
  achievements: [
    {
      element: '[data-tour="achievements-add"]',
      popover: {
        title: 'Thêm thành tích & AI nhập hàng loạt',
        description:
          'Mở Drawer để nhập tay hoặc kéo thả 1–30 tệp minh chứng cho AI tự đọc và điền sẵn thông tin. Bên trong Drawer có nút ? hướng dẫn riêng.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="achievements-tabs"]',
      popover: {
        title: 'Tất cả & Thùng rác',
        description: 'Chuyển đổi giữa danh sách hiện hành và Thùng rác (hỗ trợ khôi phục hoặc xóa vĩnh viễn).',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="achievements-toolbar"]',
      popover: {
        title: 'Tìm kiếm & Bộ lọc đa chiều',
        description: 'Lọc nhanh theo tên, loại thành tích, năm đạt được, đơn vị cấp và thứ tự sắp xếp.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="achievements-list"]',
      popover: {
        title: 'Danh sách thành tích & Xem trước minh chứng',
        description: 'Bấm biểu tượng con mắt để xem chi tiết, xem trước PDF/ảnh trực tiếp hoặc AI quét lại minh chứng.',
        side: 'top',
      },
    },
  ],
  'discovery-personal': [
    {
      element: '[data-tour="discovery-scope"]',
      popover: {
        title: 'Chế độ Cá nhân / Tổ chức',
        description: 'Chuyển giữa đối chiếu hồ sơ cá nhân và quét hàng loạt cho đơn vị bạn quản lý.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="discovery-date"]',
      popover: {
        title: 'Ngày đối chiếu',
        description: 'Chọn mốc ngày xét duyệt để hệ thống tự lọc đúng các phiên bản quy chế đang có hiệu lực.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="discovery-sidebar"]',
      popover: {
        title: 'Danh sách quy chế & Bộ lọc trạng thái',
        description: 'Tìm nhanh quy chế, lọc theo Đạt / Chưa đạt / Chưa xét và tích chọn nhiều quy chế cùng lúc.',
        side: 'right',
      },
    },
    {
      element: '[data-tour="discovery-evaluate"]',
      popover: {
        title: 'Chạy đối chiếu hàng loạt',
        description: 'Bấm Đối chiếu để chấm đồng thời tất cả các quy chế đã tích chọn.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="discovery-detail"]',
      popover: {
        title: 'Chi tiết tiêu chí, AI đọc trực tiếp & Xuất ZIP',
        description:
          'Xem từng điều khoản đạt/thiếu, chạy "AI đọc & đánh giá", xem Lịch sử chạy, tải bộ minh chứng (ZIP) hoặc tạo Mục tiêu KPI từ tiêu chí còn thiếu.',
        side: 'left',
      },
    },
  ],
  'discovery-org': [
    {
      element: '[data-tour="discovery-scope"]',
      popover: {
        title: 'Tab Đối chiếu Tổ chức',
        description: 'Khu vực dành cho quản lý đơn vị để rà soát hồ sơ hàng loạt theo Khoa/Phòng/Trường.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="discovery-org-controls"]',
      popover: {
        title: 'Thiết lập đơn vị & Ngày xét',
        description: 'Chọn đơn vị cần quét, bật "Gồm đơn vị trực thuộc" và lọc theo khoa/đơn vị con.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="discovery-org-pickers"]',
      popover: {
        title: 'Chọn Thành viên × Quy chế',
        description: 'Chọn tối đa 500 thành viên và nhiều quy chế để chạy đối chiếu đồng thời.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="discovery-org-results"]',
      popover: {
        title: 'Kết quả & Gửi thông báo hàng loạt',
        description: 'Lọc người đạt/thiếu và mở popup xem trước để gửi thông báo kèm hạn bổ sung hồ sơ.',
        side: 'top',
      },
    },
  ],
  goals: [
    {
      element: '[data-tour="goals-add"]',
      popover: {
        title: 'Tạo mục tiêu mới (Có mẫu sẵn)',
        description: 'Hỗ trợ 5 mẫu mục tiêu giảng viên có sẵn và tùy chọn tự cộng tiến độ từ thành tích gắn kết.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="goals-filters"]',
      popover: {
        title: 'Lọc theo trạng thái & Nguồn',
        description: 'Theo dõi riêng mục tiêu Sắp đến hạn, Quá hạn, Hoàn thành hoặc Đồng bộ từ đối chiếu quy chế.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="goals-list"]',
      popover: {
        title: 'Danh sách & Chi tiết mục tiêu',
        description: 'Bấm vào một mục tiêu để mở popup cập nhật tiến độ, quản lý checklist công việc và gắn thành tích.',
        side: 'top',
      },
    },
  ],
  'regulations-list': [
    {
      element: '[data-tour="regulations-add"]',
      popover: {
        title: 'Thêm quy chế (AI tự tách đa danh hiệu)',
        description:
          'Mở Drawer kéo thả PDF/DOCX để AI tự tách nhiều danh hiệu và công bố sẵn sàng đối chiếu. Có nút ? hướng dẫn bên trong Drawer.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="regulations-tabs"]',
      popover: {
        title: 'Phạm vi quy chế',
        description: 'Xem các quy chế Đang áp dụng hoặc lọc theo nguồn Trường, Khoa, Cá nhân và Đã lưu trữ.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="regulations-filters"]',
      popover: {
        title: 'Phân loại lĩnh vực & Chế độ xem',
        description: 'Lọc theo Nghiên cứu, Giảng dạy, Thi đua và chuyển đổi hiển thị dạng Bảng hoặc Lưới.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="regulations-list"]',
      popover: {
        title: 'Danh sách quy chế',
        description: 'Bấm vào bất kỳ quy chế nào để mở màn hình Chi tiết tiêu chí, xem PDF gốc và chia sẻ.',
        side: 'top',
      },
    },
  ],
  'regulations-detail': [
    {
      element: '[data-tour="regulation-detail-header"]',
      popover: {
        title: 'Thông tin & Chuyển phiên bản',
        description: 'Xem trạng thái công bố, thời gian hiệu lực và chuyển đổi giữa các phiên bản của quy chế.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="regulation-detail-actions"]',
      popover: {
        title: 'Thao tác nhanh trên quy chế',
        description: 'Áp dụng cho hồ sơ cá nhân, Xem văn bản PDF gốc, mở popup Chia sẻ & Phạm vi hoặc Tạo bản nháp mới.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="regulation-detail-editor"]',
      popover: {
        title: 'Danh sách tiêu chí & Biên tập',
        description: 'Xem toàn bộ tiêu chí bắt buộc/loại trừ; người có quyền có thể thêm nhóm tiêu chí, sửa luật và công bố.',
        side: 'top',
      },
    },
  ],
  'profile-personal': [
    {
      element: '[data-tour="profile-tabs"]',
      popover: {
        title: '3 Tab Hồ sơ, CV & Bảo mật',
        description: 'Chuyển nhanh giữa Thông tin cá nhân, Thiết kế CV và Đổi mật khẩu.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="profile-identity"]',
      popover: {
        title: 'Thẻ định danh cá nhân',
        description: 'Xem nhanh vai trò (Sinh viên/Giảng viên), đơn vị trực thuộc và nút chuyển nhanh sang thiết kế CV.',
        side: 'right',
      },
    },
    {
      element: '[data-tour="profile-form"]',
      popover: {
        title: 'Cập nhật thông tin cá nhân',
        description: 'Chỉnh sửa họ tên, ngày sinh, nhóm đối tượng (dùng khi xét quy chế) và tiểu sử.',
        side: 'left',
      },
    },
  ],
  'profile-cv': [
    {
      element: '[data-tour="profile-tabs"]',
      popover: {
        title: 'Tab CV cá nhân',
        description: 'Nơi thiết kế, kéo thả bố cục và xuất bản CV công khai của riêng bạn.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="cv-config"]',
      popover: {
        title: 'Ngăn kéo Mẫu CV, Bố cục & Thông tin',
        description: 'Chọn 1 trong 6 mẫu giao diện, bật/tắt khối mục hoặc bổ sung thông tin cá nhân đồng bộ 2 chiều.',
        side: 'right',
      },
    },
    {
      element: '[data-tour="cv-actions"]',
      popover: {
        title: 'Chia sẻ, In PDF & Lưu CV',
        description: 'Cài đặt link /cv/ten-ban, mã QR, in/lưu PDF và lưu cấu hình CV.',
        side: 'top',
      },
    },
    {
      element: '[data-tour="cv-preview"]',
      popover: {
        title: 'Xem trước toàn trang & Kéo thả trực tiếp',
        description: 'Bản xem trước khổ A4 cập nhật tức thời; bạn có thể kéo thả sắp xếp các mục trực tiếp trên trang CV.',
        side: 'left',
      },
    },
  ],
  'profile-security': [
    {
      element: '[data-tour="profile-tabs"]',
      popover: {
        title: 'Tab Bảo mật tài khoản',
        description: 'Quản lý mật khẩu đăng nhập của tài khoản hiện tại.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="profile-security-form"]',
      popover: {
        title: 'Đổi mật khẩu an toàn',
        description: 'Nhập mật khẩu hiện tại và mật khẩu mới tối thiểu 8 ký tự; sau khi đổi bạn sẽ đăng nhập lại.',
        side: 'right',
      },
    },
  ],
  reports: [
    {
      element: '[data-tour="reports-kpis"]',
      fallbackElement: '[data-tour="reports-root"]',
      popover: {
        title: '4 Chỉ số thống kê nhanh',
        description: 'Tổng thành tích, Phân loại nổi bật nhất, Số hồ sơ có tệp minh chứng và Giai đoạn ghi nhận.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="reports-year-filter"]',
      popover: {
        title: 'Bộ lọc theo năm',
        description: 'Chọn từng năm để lọc lại toàn bộ số liệu và biểu đồ bên dưới.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="reports-charts"]',
      popover: {
        title: 'Biểu đồ phân bổ theo năm & phân loại',
        description: 'So sánh tỷ trọng thành tích qua các năm và theo từng nhóm phân loại.',
        side: 'top',
      },
    },
  ],
  'organizations-list': [
    {
      element: '[data-tour="orgs-actions"]',
      popover: {
        title: 'Lời mời & Xin tham gia đơn vị',
        description: 'Kiểm tra lời mời đang chờ, gửi yêu cầu gia nhập khoa/tổ chức hoặc tạo tổ chức mới (nếu có quyền).',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="orgs-list"]',
      popover: {
        title: 'Danh sách tổ chức trực thuộc',
        description: 'Xem cây phân tầng cha–con và bấm vào một đơn vị để mở Không gian làm việc chi tiết.',
        side: 'top',
      },
    },
  ],
  'organizations-detail': [
    {
      element: '[data-tour="orgs-workspace-header"]',
      popover: {
        title: 'Không gian làm việc tổ chức',
        description: 'Hiển thị tên đơn vị đang chọn và nút quay lại danh sách tổ chức.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="orgs-workspace-tabs"]',
      popover: {
        title: 'Tab Thành viên & Cơ cấu tổ chức',
        description: 'Quản lý danh sách thành viên, phân quyền chi tiết hoặc tạo thêm đơn vị con.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="orgs-members"]',
      popover: {
        title: 'Danh sách thành viên & Popup Phân quyền',
        description: 'Mời thành viên mới qua email và bấm biểu tượng bút để cấp quyền nhanh theo vai trò có sẵn.',
        side: 'top',
      },
    },
  ],
  admin: [
    {
      element: '[data-tour="admin-tabs"]',
      popover: {
        title: '3 Phân hệ Quản trị hệ thống',
        description: 'Chuyển đổi giữa quản lý Tài khoản, Phân quyền toàn hệ thống và Danh mục loại thành tích.',
        side: 'bottom',
      },
    },
    {
      element: '[data-tour="admin-panel"]',
      popover: {
        title: 'Khu vực thao tác quản trị',
        description: 'Tìm kiếm, khóa/mở tài khoản, cấp/thu hồi quyền Quản trị hệ thống hoặc thêm loại thành tích mới.',
        side: 'top',
      },
    },
  ],
};

export const DRAWER_TOURS = {
  'achievement-drawer': [
    {
      element: '[data-tour="drawer-ach-ai"]',
      title: '1/4 · AI trích xuất & Nhập hàng loạt (30 tệp)',
      description:
        'Kéo thả 1 minh chứng để AI tự điền form, hoặc chọn nhiều tệp (tối đa 30) để hệ thống tự tạo hàng loạt thành tích trong nền.',
    },
    {
      element: '[data-tour="drawer-ach-basic"]',
      title: '2/4 · Thông tin cơ bản & Loại thành tích',
      description:
        'Chọn đúng "Loại thành tích" để hệ thống tự động mở các trường chuyên biệt phục vụ đối chiếu quy chế.',
    },
    {
      element: '[data-tour="drawer-ach-details"]',
      title: '3/4 · Thông tin chi tiết bổ sung',
      description:
        'Nhập số giờ, số tiết, % đóng góp hoặc tự thêm trường tùy chỉnh để tính toán chính xác khi đối chiếu.',
    },
    {
      element: '[data-tour="drawer-ach-actions"]',
      title: '4/4 · Kiểm tra & Lưu thành tích',
      description:
        'Nếu AI có đề xuất chỉnh sửa, hãy bấm Áp dụng hoặc Giữ nguyên rồi bấm Lưu thành tích.',
    },
  ],
  'regulation-drawer': [
    {
      element: '[data-tour="drawer-reg-ai"]',
      title: '1/2 · AI tự tách quy chế đa danh hiệu',
      description:
        'Kéo thả tối đa 10 tệp PDF/DOCX (thông tư, quyết định). AI sẽ tự tách thành từng danh hiệu riêng biệt kèm bộ tiêu chí.',
    },
    {
      element: '[data-tour="drawer-reg-manual"]',
      title: '2/2 · Hoặc tự tạo quy chế thủ công',
      description:
        'Mở mục này nếu bạn muốn tự nhập tên, mã quy chế, phạm vi áp dụng và thiết lập từng tiêu chí theo 3 bước.',
    },
  ],
};
