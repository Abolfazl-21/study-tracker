let db;
const request = indexedDB.open("StudyTrackerDB", 1);

request.onerror = e => console.log("DB خطا:", e);
request.onsuccess = e => {
  db = e.target.result;
  console.log("DB آماده است");
  loadReports();
  refreshChartsAndDropdowns(); // بعد از loadReports
  updateDashboard();
};

request.onupgradeneeded = e => {
  db = e.target.result;
  const store = db.createObjectStore("reports", { keyPath: "id", autoIncrement: true });
  console.log("Store ایجاد شد");
};

// ===== ثبت گزارش =====
const reportForm = document.getElementById("reportForm");
reportForm.addEventListener("submit", e => {
  e.preventDefault();
  const report = {
    lesson: document.getElementById("lesson").value,
    date: document.getElementById("date").value,
    X: parseInt(document.getElementById("X").value),
    Y: parseInt(document.getElementById("Y").value),
    A: parseInt(document.getElementById("A").value),
    B: parseInt(document.getElementById("B").value),
    alpha: parseInt(document.getElementById("alpha").value),
    beta: parseInt(document.getElementById("beta").value),
    notes: document.getElementById("notes").value
  };
  const tx = db.transaction("reports", "readwrite");
  tx.objectStore("reports").add(report);
  tx.oncomplete = () => {
    reportForm.reset();
    loadReports();
    refreshChartsAndDropdowns();
    updateDashboard();
  };
});

// ===== نمایش جدول با حذف =====
function loadReports(filter = {}) {
  const tbody = document.querySelector("#reportsTable tbody");
  tbody.innerHTML = "";
  const tx = db.transaction("reports", "readonly");
  const store = tx.objectStore("reports");
  store.openCursor().onsuccess = function(e) {
    const cursor = e.target.result;
    if (cursor) {
      const r = cursor.value;
      if (filter.lesson && !r.lesson.includes(filter.lesson)) { cursor.continue(); return; }
      if (filter.from && r.date < filter.from) { cursor.continue(); return; }
      if (filter.to && r.date > filter.to) { cursor.continue(); return; }
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${r.lesson}</td>
        <td>${r.date}</td>
        <td>${r.X}</td>
        <td>${r.Y}</td>
        <td>${r.A}</td>
        <td>${r.B}</td>
        <td>${r.alpha}</td>
        <td>${r.beta}</td>
        <td>${r.notes}</td>
        <td><button class="deleteBtn" data-id="${r.id}">🗑️</button></td>
      `;
      tbody.appendChild(tr);
      cursor.continue();
    }
    document.querySelectorAll(".deleteBtn").forEach(btn => {
      btn.onclick = () => {
        const id = Number(btn.dataset.id);
        db.transaction("reports", "readwrite").objectStore("reports").delete(id).onsuccess = () => {
          loadReports();
          refreshChartsAndDropdowns();
          updateDashboard();
        };
      };
    });
  };
}

// ===== فیلتر جدول =====
document.getElementById("applyFilter").onclick = () => {
  const lesson = document.getElementById("filterLesson").value;
  const from = document.getElementById("filterFrom").value;
  const to = document.getElementById("filterTo").value;
  loadReports({ lesson, from, to });
};
document.getElementById("clearFilter").onclick = () => {
  document.getElementById("filterLesson").value = "";
  document.getElementById("filterFrom").value = "";
  document.getElementById("filterTo").value = "";
  loadReports();
};

// ===== داشبورد =====
function updateDashboard() {
  const tx = db.transaction("reports", "readonly");
  const store = tx.objectStore("reports");
  const reports = [];
  store.openCursor().onsuccess = e => {
    const cursor = e.target.result;
    if (cursor) { reports.push(cursor.value); cursor.continue(); }
    else {
      const totalA = reports.reduce((sum,r)=>sum+r.A,0);
      const totalB = reports.reduce((sum,r)=>sum+r.B,0);
      const totalAlpha = reports.reduce((sum,r)=>sum+r.alpha,0);
      const totalBeta = reports.reduce((sum,r)=>sum+r.beta,0);
      const totalX = reports.reduce((sum,r)=>sum+r.X,0);
      const totalY = reports.reduce((sum,r)=>sum+r.Y,0);

      document.getElementById("rule1Bar").value = totalA+totalB;
      document.getElementById("rule1Text").textContent = `${totalA+totalB} / 72`;

      const perc2 = Math.min(100, (totalA<=totalB?100:0));
      document.getElementById("rule2Bar").value = perc2;
      document.getElementById("rule2Text").textContent = perc2+"%";
      
      //فرمول 2A <= B
      const perc2a = Math.min(100, (2*totalA <= totalB ? 100 : 0));
      document.getElementById("rule2aBar").value = perc2a;
      document.getElementById("rule2aText").textContent = perc2a + "%";

      const perc3 = Math.min(100,(totalBeta>=totalAlpha?100:0));
      document.getElementById("rule3Bar").value = perc3;
      document.getElementById("rule3Text").textContent = perc3+"%";

      document.getElementById("rule4Bar").value = totalX+totalY;
      document.getElementById("rule4Text").textContent = `${totalX+totalY} / 800`;
      // فرمول X + Y >= 1200
      const val4a = totalX + totalY;
      document.getElementById("rule4aBar").value = Math.min(val4a, 1200);
       // پروگرس بار تا 1200
      document.getElementById("rule4aText").textContent = `${val4a} / 1200`;
    }
  };
}

// ===== تاریخ و ساعت زنده =====
function updateTime() {
  const now = new Date();
  const formatted = now.toLocaleString("en-IR",{hour12:false});
  document.getElementById("currentTime").textContent = formatted;
}
setInterval(updateTime,1000);
updateTime();

// ===== ناوبری =====
function showSection(id){
  document.querySelectorAll(".section").forEach(s=>s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

// ===== حالت شب/روشن =====
document.getElementById("toggleTheme").onclick = () => {
  document.body.classList.toggle("dark");
};

// ===== بکاپ و ریستور =====
document.getElementById("backupData").onclick = ()=>{
  const tx = db.transaction("reports","readonly").objectStore("reports");
  const allData = [];
  tx.openCursor().onsuccess = e => {
    const cursor = e.target.result;
    if(cursor){ allData.push(cursor.value); cursor.continue(); }
    else{
      const blob = new Blob([JSON.stringify(allData)],{type:"application/json"});
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href=url; a.download="backup.json"; a.click(); URL.revokeObjectURL(url);
    }
  };
};
document.getElementById("restoreData").onclick = ()=>{
  const input=document.createElement("input"); input.type="file"; input.accept="application/json";
  input.onchange=()=>{
    const file=input.files[0]; const reader=new FileReader();
    reader.onload=e=>{
      const data=JSON.parse(e.target.result);
      const tx=db.transaction("reports","readwrite").objectStore("reports");
      data.forEach(r=>tx.add(r));
      tx.transaction.oncomplete=()=>{
        loadReports(); refreshChartsAndDropdowns(); updateDashboard();
      };
    };
    reader.readAsText(file);
  };
  input.click();
};

// ===== ریست کل داده‌ها =====
document.getElementById("resetData").onclick = ()=>{
  if(confirm("آیا مطمئن هستید؟")){
    db.transaction("reports","readwrite").objectStore("reports").clear().onsuccess=()=>{
      loadReports(); refreshChartsAndDropdowns(); updateDashboard();
    };
  }
};

// =================== نمودارها ===================
let testsChart = new Chart(document.getElementById("testsChart"), {
  type: "line",
  data: {
    labels: [],
    datasets: [{
      label: "تست‌ها",
      data: [],
      borderColor: "#420707", 
      backgroundColor: "rgba(66, 7, 7,0.2)", // رنگ پشت نمودار کمی شفاف
      fill: true,
      tension: 0.3 // خطوط نرم و خمیده
    }]
  },
  options: {
    responsive: true,
    plugins: {
      legend: {
        labels: { color: "#1a1a1a", font: { family: "Poppins", weight: 600 } } // رنگ و فونت لیبل
      }
    },
    scales: {
      x: {
        ticks: { color: "rgb(0, 0,0)", font: { family: "Poppins", weight: 500 } }, // رنگ اعداد محور X
        grid: { color: "rgba(0, 0, 0, 0.2)" } // رنگ خطوط شبکه X
      },
      y: {
        ticks: { color: "rgb(0, 0,0)", font: { family: "Poppins", weight: 500 } }, // رنگ اعداد محور Y
        grid: { color: "rgba(0,0,0,0.2)" } // رنگ خطوط شبکه Y
      }
    }
  }
});

let timeChart = new Chart(document.getElementById("timeChart"), {
  type: "line",
  data: {
    labels: [],
    datasets: [{
      label: "زمان‌ها",
      data: [],
      borderColor: "rgb(37, 158, 0)", 
      backgroundColor: "rgba(21, 66, 7,0.2)", // رنگ پشت نمودار کمی شفاف
      fill: true,
      tension: 0.3
    }]
  },
  options: {
    responsive: true,
    plugins: {
      legend: {
        labels: { color: "#1a1a1a", font: { family: "Poppins", weight: 600 } }
      }
    },
    scales: {
      x: {
        ticks: { color: "rgb(0, 0,0)", font: { family: "Poppins", weight: 500 } },
        grid: { color: "rgba(0,0,0,0.2)" }
      },
      y: {
        ticks: { color: "rgb(0, 0, 0)", font: { family: "Poppins", weight: 500 } },
        grid: { color: "rgba(0,0,0,0.2)" }
      }
    }
  }
});

// ===== پر کردن dropdown درس‌ها =====
function populateLessonDropdowns() {
  const tx = db.transaction("reports", "readonly").objectStore("reports");
  const lessons = new Set();
  tx.openCursor().onsuccess = e => {
    const cursor = e.target.result;
    if(cursor){ 
      lessons.add(cursor.value.lesson); 
      cursor.continue(); 
    } else {
      const chartLesson = document.getElementById("chartLesson");
      const timeLesson = document.getElementById("timeLesson");
      chartLesson.innerHTML = '<option value="">همه دروس</option>';
      timeLesson.innerHTML = '<option value="">همه دروس</option>';
      lessons.forEach(lesson => {
        chartLesson.innerHTML += `<option value="${lesson}">${lesson}</option>`;
        timeLesson.innerHTML += `<option value="${lesson}">${lesson}</option>`;
      });
    }
  };
}

// ===== رسم و بروزرسانی نمودارها =====
function updateCharts(){
  const lessonTest = document.getElementById("chartLesson").value;
  const fromTest = document.getElementById("chartFrom").value;
  const toTest = document.getElementById("chartTo").value;
  const typeTest = document.getElementById("chartTestType").value;

  const lessonTime = document.getElementById("timeLesson").value;
  const fromTime = document.getElementById("timeFrom").value;
  const toTime = document.getElementById("timeTo").value;
  const typeTime = document.getElementById("chartTimeType").value;

  const tx = db.transaction("reports", "readonly").objectStore("reports");
  const reports = [];
  tx.openCursor().onsuccess = e => {
    const cursor = e.target.result;
    if(cursor){ reports.push(cursor.value); cursor.continue(); }
    else{
      // نمودار تست‌ها
      const filteredTest = reports.filter(r=>{
        if(lessonTest && r.lesson !== lessonTest) return false;
        if(fromTest && r.date < fromTest) return false;
        if(toTest && r.date > toTest) return false;
        return true;
      });
      const labelsTest = filteredTest.map(r=>r.date);
      const dataTest = filteredTest.map(r=> typeTest==="Y"? r.Y : r.X + r.Y );
      testsChart.data.labels = labelsTest;
      testsChart.data.datasets[0].data = dataTest;
      testsChart.update();

      // نمودار زمان
      const filteredTime = reports.filter(r=>{
        if(lessonTime && r.lesson !== lessonTime) return false;
        if(fromTime && r.date < fromTime) return false;
        if(toTime && r.date > toTime) return false;
        return true;
      });
      const labelsTime = filteredTime.map(r=>r.date);
      const dataTime = filteredTime.map(r=> typeTime==="B"? r.B : r.A + r.B );
      timeChart.data.labels = labelsTime;
      timeChart.data.datasets[0].data = dataTime;
      timeChart.update();
    }
  };
}

// ===== فیلتر نمودارها =====
document.getElementById("updateTestChart").onclick = updateCharts;
document.getElementById("updateTimeChart").onclick = updateCharts;

// ===== فراخوانی همزمان dropdown و نمودار =====
function refreshChartsAndDropdowns() {
  populateLessonDropdowns();
  updateCharts();
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js');
}

