(() => {
  const CSV_PATH = "enrollment.csv";
  const BACHELOR_REGULAR_LEVEL = "ปริญญาตรี หลักสูตรปกติ";
  const YEARS = ["2567", "2568", "2569", "2570"];

  const facultyFilterEl = document.getElementById("facultyFilter");
  const levelFilterEl = document.getElementById("levelFilter");
  const resetFiltersBtn = document.getElementById("resetFiltersBtn");
  const filterSummaryEl = document.getElementById("filterSummary");
  const dataStatusEl = document.getElementById("dataStatus");
  const errorBannerEl = document.getElementById("errorBanner");

  const kpiTotalEl = document.getElementById("kpiTotal");
  const kpiTotalSubEl = document.getElementById("kpiTotalSub");
  const kpi2569El = document.getElementById("kpi2569");
  const kpi2569SubEl = document.getElementById("kpi2569Sub");
  const kpiPctChangeEl = document.getElementById("kpiPctChange");
  const kpiPctChangeSubEl = document.getElementById("kpiPctChangeSub");
  const kpiBachelorShareEl = document.getElementById("kpiBachelorShare");
  const kpiBachelorShareSubEl = document.getElementById("kpiBachelorShareSub");

  let allRows = [];
  let yearChartInstance = null;
  let facultyChartInstance = null;

  const numFmt = new Intl.NumberFormat("th-TH");
  const pctFmt = new Intl.NumberFormat("th-TH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  function showError(message) {
    errorBannerEl.textContent = message;
    errorBannerEl.hidden = false;
    dataStatusEl.textContent = "โหลดข้อมูลไม่สำเร็จ";
  }

  function populateSelectOptions(selectEl, values, defaultLabel) {
    selectEl.innerHTML = "";
    const defaultOpt = document.createElement("option");
    defaultOpt.value = "";
    defaultOpt.textContent = defaultLabel;
    selectEl.appendChild(defaultOpt);

    values.forEach((value) => {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = value;
      selectEl.appendChild(opt);
    });
  }

  function sumStudents(rows) {
    return rows.reduce((acc, row) => acc + row.students, 0);
  }

  function updateKPIs(filteredRows) {
    const totalAll = sumStudents(filteredRows);
    const rows2568 = filteredRows.filter((r) => r.academic_year === "2568");
    const rows2569 = filteredRows.filter((r) => r.academic_year === "2569");
    const total2568 = sumStudents(rows2568);
    const total2569 = sumStudents(rows2569);
    const total2569BachelorReg = sumStudents(
      rows2569.filter((r) => r.level === BACHELOR_REGULAR_LEVEL)
    );

    kpiTotalEl.textContent = `${numFmt.format(totalAll)} คน`;
    kpiTotalSubEl.textContent = `จากข้อมูล ${numFmt.format(filteredRows.length)} รายการ (ปี 2567–2570)`;

    kpi2569El.textContent = `${numFmt.format(total2569)} คน`;
    const shareOfAll = totalAll > 0 ? (total2569 / totalAll) * 100 : 0;
    kpi2569SubEl.textContent =
      totalAll > 0
        ? `คิดเป็น ${pctFmt.format(shareOfAll)}% ของยอดรวม 4 ปี`
        : "ไม่มีข้อมูลในช่วงที่เลือก";

    kpiPctChangeEl.classList.remove("positive", "negative");
    if (total2568 > 0) {
      const pctChange = ((total2569 - total2568) / total2568) * 100;
      const diff = total2569 - total2568;
      const sign = pctChange > 0 ? "+" : "";
      const diffSign = diff > 0 ? "+" : "";
      kpiPctChangeEl.textContent = `${sign}${pctFmt.format(pctChange)}%`;
      if (pctChange > 0) kpiPctChangeEl.classList.add("positive");
      if (pctChange < 0) kpiPctChangeEl.classList.add("negative");
      kpiPctChangeSubEl.textContent = `ปี 2569 (${numFmt.format(total2569)}) เทียบปี 2568 (${numFmt.format(total2568)}) • ต่าง ${diffSign}${numFmt.format(diff)} คน`;
    } else {
      kpiPctChangeEl.textContent = "—";
      kpiPctChangeSubEl.textContent =
        total2569 > 0
          ? `ปี 2568 มียอด 0 คน (ปี 2569: ${numFmt.format(total2569)} คน)`
          : "ไม่มีข้อมูลปี 2568 และ 2569 ในตัวกรองนี้";
    }

    if (total2569 > 0) {
      const bachelorShare = (total2569BachelorReg / total2569) * 100;
      kpiBachelorShareEl.textContent = `${pctFmt.format(bachelorShare)}%`;
      kpiBachelorShareSubEl.textContent = `${numFmt.format(total2569BachelorReg)} / ${numFmt.format(total2569)} คน ในปี 2569`;
    } else {
      kpiBachelorShareEl.textContent = "—";
      kpiBachelorShareSubEl.textContent = "ไม่มีข้อมูลปี 2569 ในตัวกรองนี้";
    }
  }

  function renderYearChart(filteredRows) {
    const totalsByYear = YEARS.map((year) =>
      sumStudents(filteredRows.filter((r) => r.academic_year === year))
    );

    const labels = [
      "2567",
      "2568",
      "2569",
      "2570 (ยังไม่ปิดรับ)",
    ];

    const backgroundColors = [
      "rgba(106, 63, 212, 0.78)",
      "rgba(106, 63, 212, 0.85)",
      "rgba(91, 60, 196, 1)",
      "rgba(217, 119, 6, 0.82)",
    ];

    const borderColors = [
      "#542eb5",
      "#542eb5",
      "#3f1f94",
      "#b45309",
    ];

    const ctx = document.getElementById("yearChart").getContext("2d");
    if (yearChartInstance) {
      yearChartInstance.destroy();
    }

    yearChartInstance = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "จำนวนผู้รายงานตัว (คน)",
            data: totalsByYear,
            backgroundColor: backgroundColors,
            borderColor: borderColors,
            borderWidth: 1,
            borderRadius: 8,
            maxBarThickness: 64,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => `ผู้รายงานตัว: ${numFmt.format(context.parsed.y)} คน`,
            },
          },
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: {
              font: { family: "'Noto Sans Thai', sans-serif", size: 12 },
            },
          },
          y: {
            beginAtZero: true,
            ticks: {
              font: { family: "'Noto Sans Thai', sans-serif", size: 12 },
              callback: (value) => numFmt.format(value),
            },
            grid: { color: "#eef2f7" },
          },
        },
      },
    });
  }

  function renderFacultyChart(filteredRows) {
    const facultyStats = new Map();

    filteredRows.forEach((row) => {
      if (!facultyStats.has(row.faculty)) {
        facultyStats.set(row.faculty, {
          total: 0,
          byYear: { 2567: 0, 2568: 0, 2569: 0, 2570: 0 },
        });
      }
      const entry = facultyStats.get(row.faculty);
      entry.total += row.students;
      if (entry.byYear[row.academic_year] !== undefined) {
        entry.byYear[row.academic_year] += row.students;
      }
    });

    const sortedFaculties = Array.from(facultyStats.entries()).sort(
      (a, b) => b[1].total - a[1].total
    );

    const labels = sortedFaculties.map(([faculty]) => faculty);
    const values = sortedFaculties.map(([, stat]) => stat.total);

    const ctx = document.getElementById("facultyChart").getContext("2d");
    if (facultyChartInstance) {
      facultyChartInstance.destroy();
    }

    facultyChartInstance = new Chart(ctx, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "ผู้รายงานตัวรวม (คน)",
            data: values,
            backgroundColor: "rgba(106, 63, 212, 0.85)",
            borderColor: "#542eb5",
            borderWidth: 1,
            borderRadius: 6,
            maxBarThickness: 32,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (context) => `รวมทั้งหมด: ${numFmt.format(context.parsed.x)} คน`,
              afterLabel: (context) => {
                const stat = sortedFaculties[context.dataIndex]?.[1];
                if (!stat) return "";
                return [
                  `• ปี 2567: ${numFmt.format(stat.byYear["2567"])} คน`,
                  `• ปี 2568: ${numFmt.format(stat.byYear["2568"])} คน`,
                  `• ปี 2569: ${numFmt.format(stat.byYear["2569"])} คน`,
                  `• ปี 2570: ${numFmt.format(stat.byYear["2570"])} คน`,
                ];
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            ticks: {
              font: { family: "'Noto Sans Thai', sans-serif", size: 12 },
              callback: (value) => numFmt.format(value),
            },
            grid: { color: "#eef2f7" },
          },
          y: {
            grid: { display: false },
            ticks: {
              font: { family: "'Noto Sans Thai', sans-serif", size: 12 },
            },
          },
        },
      },
    });
  }

  function applyFilters() {
    const selectedFaculty = facultyFilterEl.value;
    const selectedLevel = levelFilterEl.value;

    const filteredRows = allRows.filter((row) => {
      const matchFaculty = !selectedFaculty || row.faculty === selectedFaculty;
      const matchLevel = !selectedLevel || row.level === selectedLevel;
      return matchFaculty && matchLevel;
    });

    if (!selectedFaculty && !selectedLevel) {
      filterSummaryEl.textContent = `แสดงข้อมูลทั้งหมด (${numFmt.format(filteredRows.length)} รายการ)`;
    } else {
      filterSummaryEl.textContent = `กรองแล้วเหลือ ${numFmt.format(filteredRows.length)} จาก ${numFmt.format(allRows.length)} รายการ`;
    }

    updateKPIs(filteredRows);
    renderYearChart(filteredRows);
    renderFacultyChart(filteredRows);
  }

  function initDashboard() {
    if (typeof Papa === "undefined" || typeof Chart === "undefined") {
      showError("ไม่สามารถโหลดไลบรารี PapaParse หรือ Chart.js จาก CDN ได้ กรุณาตรวจสอบการเชื่อมต่ออินเทอร์เน็ต");
      return;
    }

    Chart.defaults.font.family = "'Noto Sans Thai', 'Segoe UI', Tahoma, sans-serif";
    Chart.defaults.color = "#334155";

    Papa.parse(CSV_PATH, {
      download: true,
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.errors && results.errors.length > 0 && results.data.length === 0) {
          showError(`อ่านไฟล์ ${CSV_PATH} ไม่สำเร็จ: ${results.errors[0].message}`);
          return;
        }

        allRows = results.data
          .map((row) => ({
            academic_year: String(row.academic_year || "").trim(),
            as_of_date: String(row.as_of_date || "").trim(),
            faculty: String(row.faculty || "").trim(),
            level: String(row.level || "").trim(),
            session: String(row.session || "").trim(),
            program: String(row.program || "").trim(),
            students: Number(row.students) || 0,
          }))
          .filter((row) => row.academic_year && row.faculty);

        const faculties = Array.from(new Set(allRows.map((r) => r.faculty))).sort((a, b) =>
          a.localeCompare(b, "th")
        );
        const levels = Array.from(new Set(allRows.map((r) => r.level))).sort((a, b) =>
          a.localeCompare(b, "th")
        );

        populateSelectOptions(facultyFilterEl, faculties, "ทุกคณะ");
        populateSelectOptions(levelFilterEl, levels, "ทุกระดับการศึกษา");

        dataStatusEl.textContent = `โหลดข้อมูลแล้ว ${numFmt.format(allRows.length)} รายการ`;
        applyFilters();
      },
      error: (err) => {
        showError(`ไม่สามารถเปิดไฟล์ ${CSV_PATH} ได้ (${err?.message || "โปรดเปิดผ่าน HTTP server เช่น localhost"})`);
      },
    });
  }

  facultyFilterEl.addEventListener("change", applyFilters);
  levelFilterEl.addEventListener("change", applyFilters);
  resetFiltersBtn.addEventListener("click", () => {
    facultyFilterEl.value = "";
    levelFilterEl.value = "";
    applyFilters();
  });

  window.addEventListener("DOMContentLoaded", initDashboard);
})();
