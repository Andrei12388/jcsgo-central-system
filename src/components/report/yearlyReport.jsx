import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { saveExcelWorkbook } from "../../lib/excelExport";

export const exportVineYearlyReportExcel = async ({
  family,
  webAppUrl,
  vines,
}) => {
  const months = [
    "JANUARY",
    "FEBRUARY",
    "MARCH",
    "APRIL",
    "MAY",
    "JUNE",
    "JULY",
    "AUGUST",
    "SEPTEMBER",
    "OCTOBER",
    "NOVEMBER",
    "DECEMBER",
  ];

  const isChecked = (val) => {
    const v = String(val || "").toUpperCase();
    return (
      val === true ||
      val === 1 ||
      val === "1" ||
      v === "YES" ||
      v === "TRUE" ||
      v === "ONSITE" ||
      v === "ONLINE"
    );
  };

  const fetchYearlyData = async () => {
    const res = await fetch(`${webAppUrl}?action=getYearlyData`);
    const json = await res.json();
    return json.data || {};
  };

  const yearData = await fetchYearlyData();
  const vineMap = new Map();

  Object.values(yearData).forEach((rows) => {
    rows.forEach((r) => {
      if (!r?.id) return;
      const vineId = String(r.v_id || "UNKNOWN");
      if (!vineMap.has(vineId)) vineMap.set(vineId, new Map());
      const group = vineMap.get(vineId);
      if (!group.has(r.id)) {
        group.set(r.id, {
          id: r.id,
          first_name: r.first_name,
          last_name: r.last_name,
          v_id: r.v_id,
          is_reg: isChecked(r.is_reg),
        });
      }
    });
  });

  const hasMonthAttendance = (rows, memberId) => {
    const userRows = rows.filter((r) => String(r.id) === String(memberId));
    return userRows.some((row) =>
      Object.keys(row).some((k) => /^WEEK/i.test(k) && isChecked(row[k]))
    );
  };

  const sheets = [];

  for (const vine of vines || []) {
    const members = Array.from(vineMap.get(String(vine.id))?.values() || []);
    if (!members.length) continue;

    const rows = [
      ["JESUS CHRIST SAVES GLOBAL OUTREACH"],
      [`${family} YEARLY VINE ATTENDANCE REPORT`],
      [`Vine: ${vine.name}`],
      [`Total Members: ${members.length}`],
      [`Exported: ${new Date().toLocaleDateString()}`],
      [`Year: ${new Date().getFullYear()}`],
      [],
      ["MEMBER", "JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC", "REMARKS"],
    ];

    const monthlyTotals = Array(months.length).fill(0);

    members.forEach((m) => {
      const values = months.map((month, monthIndex) => {
        const monthRows = yearData[month] || [];
        const attended = hasMonthAttendance(monthRows, m.id);

        if (attended) {
          monthlyTotals[monthIndex] += 1;
          return "/";
        }

        return "";
      });
      rows.push([`${m.first_name || ""} ${m.last_name || ""}`.trim(), ...values, ""]);
    });

    rows.push([
      "TOTAL",
      ...monthlyTotals,
      monthlyTotals.reduce((sum, count) => sum + count, 0),
    ]);

    sheets.push({ name: `Vine ${vine.name}`.slice(0, 31), rows });
  }

  saveExcelWorkbook(`${family || "Family"}-Yearly-Vine-Report-${new Date().getFullYear()}`, sheets);
};

export const generateVineYearlyReport = async ({
  family,
  webAppUrl,
  vines,
}) => {
  const doc = new jsPDF("p", "mm", "a4");

  const isChecked = (val) => {
    const v = String(val || "").toUpperCase();
    return (
      val === true ||
      val === 1 ||
      val === "1" ||
      v === "YES" ||
      v === "TRUE" ||
      v === "ONSITE" ||
      v === "ONLINE"
    );
  };

  const months = [
    "JANUARY","FEBRUARY","MARCH","APRIL","MAY","JUNE",
    "JULY","AUGUST","SEPTEMBER","OCTOBER","NOVEMBER","DECEMBER"
  ];

  const exportDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const fetchYearlyData = async () => {
    const res = await fetch(`${webAppUrl}?action=getYearlyData`);
    const json = await res.json();
    return json.data || {};
  };

  const yearData = await fetchYearlyData();
  console.log("Yearly Data:", yearData.JANUARY[0]);

  const vineMap = new Map();

  Object.values(yearData).forEach((rows) => {
    rows.forEach((r) => {
      if (!r?.id) return;

      const vineId = String(r.v_id || "UNKNOWN");

      if (!vineMap.has(vineId)) {
        vineMap.set(vineId, new Map());
      }

      const group = vineMap.get(vineId);

      if (!group.has(r.id)) {
       group.set(r.id, {
  id: r.id,
  first_name: r.first_name,
  last_name: r.last_name,
  v_id: r.v_id,
  is_reg: isChecked(r.is_reg),
});
      }
    });
  });

  const hasMonthAttendance = (rows, memberId) => {
    const userRows = rows.filter(
      (r) => String(r.id) === String(memberId)
    );

    return userRows.some((row) =>
      Object.keys(row).some(
        (k) => /^WEEK/i.test(k) && isChecked(row[k])
      )
    );
  };

  let isFirstPage = true;

  // =========================
  // MAIN VINE REPORT PAGES
  // =========================
  for (const vine of vines) {
    const vineId = String(vine.id);

    const members =
      Array.from(vineMap.get(vineId)?.values() || []);

    if (!members.length) continue;

    if (!isFirstPage) doc.addPage();
    isFirstPage = false;

    // HEADER
    doc.setFontSize(14);
    doc.text("JESUS CHRIST SAVES GLOBAL OUTREACH", 105, 15, {
      align: "center",
    });

    doc.setFontSize(12);
    doc.text(`${family} YEARLY VINE ATTENDANCE REPORT`, 105, 22, {
      align: "center",
    });

    doc.setFontSize(10);
    doc.text(`Vine: ${vine.name}`, 14, 32);
    doc.text(`Total Members: ${members.length}`, 14, 38);
    doc.text(`Exported: ${exportDate}`, 14, 44);
    doc.text(`Year: ${new Date().getFullYear()}`, 14, 50);

    const checkCells = [];
    const monthlyTotals = Array(12).fill(0);

    const body = members.map((m, rowIndex) => [
      `${m.first_name || ""} ${m.last_name || ""}`.trim(),

      ...months.map((month, colIndex) => {
        const rows = yearData[month] || [];
        const checked = hasMonthAttendance(rows, m.id);

        if (checked) {
          checkCells.push({
            row: rowIndex,
            col: colIndex + 1,
          });

          monthlyTotals[colIndex] += 1;
        }

        return "";
      }),

      "",
    ]);

    // TOTAL ROW
    body.push([
      "TOTAL",
      ...monthlyTotals.map((t) => String(t)),
      "",
    ]);

    autoTable(doc, {
      startY: 55,
      head: [[
        "MEMBER",
        "JAN","FEB","MAR","APR","MAY","JUN",
        "JUL","AUG","SEP","OCT","NOV","DEC",
        "REMARKS",
      ]],
      body,
      theme: "grid",
      styles: {
        fontSize: 7,
        halign: "center",
      },
      headStyles: {
        fillColor: [15, 118, 110],
        textColor: 255,
      },

      didParseCell: (data) => {
  // Skip TOTAL row
  if (data.section !== "body") return;
  if (data.row.index >= members.length) return;

  // MEMBER column only
  if (data.column.index === 0) {
    const member = members[data.row.index];

    if (member?.is_reg) {
      data.cell.styles.fillColor = [34, 197, 94]; // Green
      data.cell.styles.textColor = [255, 255, 255]; // White text
      data.cell.styles.fontStyle = "bold";
    }
  }
},

      didDrawCell: (data) => {
        const isCheck = checkCells.some(
          (c) =>
            c.row === data.row.index &&
            c.col === data.column.index
        );

        if (isCheck && data.section === "body") {
          doc.setTextColor(0, 160, 0);

          doc.text(
            "/",
            data.cell.x + data.cell.width / 2,
            data.cell.y + data.cell.height / 2 + 2,
            { align: "center" }
          );

          doc.setTextColor(0, 0, 0);
        }
      },

      columnStyles: {
        0: { cellWidth: 40 },
        13: { cellWidth: 30 },
      },
    });
  }

  const blob = doc.output("blob");
  const url = URL.createObjectURL(blob);
  window.open(url);
};

export const generateSelectedVineYearlyAttendanceTotalsReport = async ({
  family,
  webAppUrl,
  vines = [],
  selectedVine,
  selectedYear = new Date().getFullYear(),
  sortBy = "lastName",
  attendanceMode = "all",
}) => {
  if (!selectedVine) {
    throw new Error("Select a vine before generating the yearly attendance totals report.");
  }

  if (!webAppUrl) {
    throw new Error("The attendance data URL is unavailable.");
  }

  const months = [
    "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
    "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER",
  ];
  const monthLabels = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const vine = vines.find((item) => String(item.id) === String(selectedVine));
  const vineName = vine?.name || `Vine #${selectedVine}`;

  const response = await fetch(`${webAppUrl}?action=getYearlyData`);
  if (!response.ok) {
    throw new Error(`Unable to retrieve yearly attendance data (${response.status}).`);
  }
  const result = await response.json();
  const yearData = result.data || {};
  const isPresent = (value) => {
    const attendance = String(value ?? "").toUpperCase();
    return attendanceMode === "onsiteOnly"
      ? attendance.includes("ONSITE")
      : attendance.includes("ONSITE") || attendance.includes("ONLINE");
  };
  const membersById = new Map();
  const monthlyAttendanceByMember = new Map();

  months.forEach((month, monthIndex) => {
    const monthRows = (yearData[month] || []).filter(
      (row) => String(row.v_id) === String(selectedVine) && row?.id
    );

    monthRows.forEach((row) => {
      const memberId = String(row.id);
      if (!membersById.has(memberId)) {
        membersById.set(memberId, {
          id: row.id,
          first_name: row.first_name || "",
          last_name: row.last_name || "",
          is_reg: row.is_reg === true || row.is_reg === 1 || ["1", "YES", "TRUE"].includes(String(row.is_reg ?? "").toUpperCase()),
        });
      }

      if (!monthlyAttendanceByMember.has(memberId)) {
        monthlyAttendanceByMember.set(memberId, Array(12).fill(0));
      }

      const attendanceCount = ["WEEK1", "WEEK2", "WEEK3", "WEEK4", "WEEK5"]
        .reduce((count, week) => count + (isPresent(row[week]) ? 1 : 0), 0);
      const monthlyCounts = monthlyAttendanceByMember.get(memberId);
      monthlyCounts[monthIndex] = Math.max(monthlyCounts[monthIndex], attendanceCount);
    });
  });

  const members = Array.from(membersById.values());
  const getYearlyAttendance = (member) =>
    (monthlyAttendanceByMember.get(String(member.id)) || []).reduce((sum, count) => sum + count, 0);

  members.sort((a, b) => {
    if (sortBy === "highestToLowest") {
      return getYearlyAttendance(b) - getYearlyAttendance(a) ||
        `${a.last_name} ${a.first_name}`.localeCompare(`${b.last_name} ${b.first_name}`);
    }
    return `${a.last_name} ${a.first_name}`.localeCompare(`${b.last_name} ${b.first_name}`);
  });
  const monthlyTotals = Array(12).fill(0);
  const body = members.map((member) => {
    const monthlyCounts = monthlyAttendanceByMember.get(String(member.id)) || Array(12).fill(0);
    const yearlyTotal = monthlyCounts.reduce((sum, count) => sum + count, 0);
    monthlyCounts.forEach((count, index) => {
      monthlyTotals[index] += count;
    });
    return [
      `${member.first_name} ${member.last_name}`.trim(),
      ...monthlyCounts,
      yearlyTotal,
    ];
  });
  body.push([
    "TOTAL ATTENDANCE",
    ...monthlyTotals,
    monthlyTotals.reduce((sum, count) => sum + count, 0),
  ]);

  const doc = new jsPDF("l", "mm", "a4");
  const exportDate = new Date().toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  doc.setFontSize(14);
  doc.text("JESUS CHRIST SAVES GLOBAL OUTREACH", 148.5, 13, { align: "center" });
  doc.setFontSize(12);
  doc.text(`${family} YEARLY VINE ATTENDANCE TOTALS REPORT`, 148.5, 20, { align: "center" });
  doc.setFontSize(9);
  doc.text(`Vine: ${vineName}`, 14, 28);
  doc.text(`Total Members: ${members.length}`, 14, 33);
  doc.text(`Exported: ${exportDate}`, 14, 38);
  doc.text(`Year: ${selectedYear}`, 14, 43);
  doc.text(
    `Monthly values count ${attendanceMode === "onsiteOnly" ? "onsite weeks only" : "onsite and online weeks"}. Sorted by ${sortBy === "highestToLowest" ? "highest yearly attendance to lowest" : "alphabetical last name"}.`,
    14,
    48
  );

  autoTable(doc, {
    startY: 52,
    head: [["MEMBER", ...monthLabels, "YEAR TOTAL"]],
    body,
    theme: "grid",
    styles: { fontSize: 7, halign: "center", cellPadding: 1.5 },
    headStyles: { fillColor: [15, 118, 110], textColor: 255 },
    columnStyles: { 0: { cellWidth: 48 }, 13: { cellWidth: 22, fontStyle: "bold" } },
    didParseCell: (data) => {
      if (data.section !== "body") return;
      if (data.row.index === members.length) {
        data.cell.styles.fillColor = [226, 232, 240];
        data.cell.styles.fontStyle = "bold";
        return;
      }
      if (data.column.index === 0 && members[data.row.index]?.is_reg) {
        data.cell.styles.fillColor = [34, 197, 94];
        data.cell.styles.textColor = [255, 255, 255];
        data.cell.styles.fontStyle = "bold";
      }
    },
  });

  const fileLabel = vineName.replace(/[<>:"/\\|?*]/g, "-").trim();
  const sortSuffix = sortBy === "highestToLowest" ? "Highest-to-Lowest" : "Alphabetical-Last-Name";
  const attendanceSuffix = attendanceMode === "onsiteOnly" ? "Onsite-Only" : "Onsite-and-Online";
  doc.save(`${family || "Family"}-${fileLabel}-Yearly-Attendance-Totals-${attendanceSuffix}-${sortSuffix}-${selectedYear}.pdf`);
};