// Chạy sớm trong <head> (không defer). Thay cho script viết thẳng trong HTML, để CSP không cần 'unsafe-inline'.
// 1) Đang mở bằng địa chỉ cũ (pages.dev / www) mà địa chỉ chính đã chạy thì chuyển sang kienhoctoan.vn.
// 2) Chỉ trang có data-pre-in (index.html): học sinh đã đăng nhập thì ẩn trang công khai trước khi vẽ, tránh nháy.
(function () {
  const h = location.hostname;
  if (h === "kienhoctoan.pages.dev" || h === "www.kienhoctoan.vn") {
    const M = "https://kienhoctoan.vn";
    fetch(M + "/assets/favicon.svg", { mode: "no-cors", cache: "no-store" })
      .then(function () { location.replace(M + location.pathname + location.search + location.hash); }, function () {});
  }
  const me = document.currentScript;
  if (me && me.hasAttribute("data-pre-in")) {
    try {
      if (localStorage.getItem("kt_stu") && !/[?&](dk|dn)=/.test(location.search)) document.documentElement.classList.add("pre-in");
    } catch { /* localStorage bị chặn: bỏ qua */ }
  }
})();
