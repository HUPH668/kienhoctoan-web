// AI-GeoLab – trang đăng nhập: chọn vai trò Học sinh / Giáo viên, nút Hiện/Ẩn khoá.
// Trước đây là script viết thẳng trong functions/ai-geolab.js; chuyển ra đây để CSP không cần 'unsafe-inline'.
(function(){
  const bStu=document.getElementById("glRoleBtnStu"), bTea=document.getElementById("glRoleBtnTea");
  const stuBox=document.getElementById("glStuBlock"), teaBox=document.getElementById("glTeaBlock");
  const roleIn=document.getElementById("glRoleField"), nameIn=document.getElementById("glStuName");
  const passIn=document.getElementById("glPassInput"), subBtn=document.getElementById("glGateSubmit");
  const tog=document.getElementById("glTogglePass");
  if (!bStu || !bTea || !tog || !passIn) return;
  function setRole(r){
    const isT = r === "teacher";
    roleIn.value = r;
    stuBox.hidden = isT;
    teaBox.hidden = !isT;
    nameIn.required = !isT;
    bStu.setAttribute("aria-selected", String(!isT));
    bTea.setAttribute("aria-selected", String(isT));
    bStu.style.background = !isT ? "#4527a0" : "transparent";
    bStu.style.color = !isT ? "#fff" : "#475569";
    bStu.style.boxShadow = !isT ? "0 6px 14px -6px rgba(69,39,160,.65)" : "none";
    bTea.style.background = isT ? "#4527a0" : "transparent";
    bTea.style.color = isT ? "#fff" : "#475569";
    bTea.style.boxShadow = isT ? "0 6px 14px -6px rgba(69,39,160,.65)" : "none";
    subBtn.textContent = isT ? "Vào trang Quản lí & Nghiên cứu Giáo viên" : "Vào phòng thí nghiệm AI-GeoLab";
    (isT ? passIn : nameIn).focus();
  }
  bStu.addEventListener("click", function(){ setRole("student"); });
  bTea.addEventListener("click", function(){ setRole("teacher"); });
  tog.addEventListener("click", function(){
    const s = passIn.type === "password";
    passIn.type = s ? "text" : "password";
    tog.textContent = s ? "Ẩn" : "Hiện";
    passIn.focus();
  });
})();
