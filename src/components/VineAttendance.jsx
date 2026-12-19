import React, { useEffect, useState } from "react";
import jsPDF from "jspdf";
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import autoTable from "jspdf-autotable";

import {
  generateVineWeeklyReport,
  exportVineWeeklyReportExcel,
} from "./report/weeklyReport";
import {
  generateCentralMonthlyReport,
  exportCentralMonthlyReportExcel,
} from "./report/monthlyReport";
import {
  generateCentralYearlySummaryReport,
  generateSelectedVineYearlySummaryReport,
  exportCentralYearlySummaryReportExcel,
} from "./report/yearlySummaryReport";
import {
  generateVineYearlyReport,
  generateSelectedVineYearlyAttendanceTotalsReport,
  exportVineYearlyReportExcel,
} from "./report/yearlyReport";
import { getSelectedWeekSunday } from "./report/weeklyReport";
import LoadingSpinner from "./ui/LoadingSpinner";
import FaqButton from "./ui/faqButton";
import StatsChart from "./report/StatsChart";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import {
  generateCentralWeeklyReport,
  exportCentralWeeklyReportExcel,
} from "./report/overallWeeklyReport";

const headerStyle = {
  position: "sticky",
  top: 0,
  background: "var(--card)",
  color: "var(--foreground)",
  padding: "10px",
  borderBottom: "1px solid var(--border)",
  textAlign: "left",
  zIndex: 1,
};

const cellStyle = {
  padding: "10px",
  borderBottom: "1px solid var(--border)",
};

export default function VineAttendance({ family, webAppUrl, time, notify }) {
  const MONTHS = [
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
    "DECEMBER"
  ];

  const timerFields = [
  "1ST_TIMER",
  "2ND_TIMER",
  "3RD_TIMER",
  "4TH_TIMER",
  "5TH_TIMER"
];

const weekOptions = [
  "WEEK1",
  "WEEK2",
  "WEEK3",
  "WEEK4",
  "WEEK5"
];

const powerfilledBaptismFields = [
  "POWER_FILLED",
  "WATER_BAPTISM"
];

const STATUS_OPTIONS = [
  '1st Timer',
  '2nd Timer',
  '3rd Timer',
  '4th Timer',
  'Regular/Active',
]

const CATEGORY_OPTIONS = ['Men', 'Women', 'Young Boys', 'Young Girls']
const MARITAL_OPTIONS = ['Single', 'Married', 'Divorced', 'Widowed']
const MINISTRY_OPTIONS = ['Music', 'Dance', 'Program', 'MultiMedia']

// VineAttendance
const [showForm, setShowForm] = useState(false)
const [showGraph, setShowGraph] = useState(false)
const [attendanceFilter, setAttendanceFilter] = useState("ALL");
const [showQueryModal, setShowQueryModal] = useState(false);
 const [members, setMembers] = useState([]);
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light')
  const [actionLoading, setActionLoading] = useState(false)
  const [loading, setLoading] = useState(true)
  const [itemsPerPage, setItemsPerPage] = useState(10);
const [form, setForm] = useState({
  last_name: "",
  first_name: "",
  contac: "",
  bday: "",
  address: "",
  status: "",
  celebration: "",
  category: "",
  marital_status: "",
  wedding_anniv: "",
  ministry: "",
  cg_leader: "",
});
  const [data, setData] = useState([])
   const [membersQuery, setMembersQuery] = useState([]);
  const [discipleSearch, setDiscipleSearch] = useState('')
    const [leaderSearch, setLeaderSearch] = useState('')
    const [searchParams] = useSearchParams()
    const selectedCelebration = searchParams.get('time') || ''
   const [isEditing, setIsEditing] = useState(false)
    const [editId, setEditId] = useState(null)
    const resetForm = () => {
    setForm({})
    setIsEditing(false)
    setEditId(null)
    setDiscipleSearch('')
    setLeaderSearch('')
    setShowForm(false)
  }

 const fetchWithTimeout = async (url, options = {}, timeout = 20000) => {
  const controller = new AbortController();

  const timeoutId = setTimeout(() => {
    controller.abort(new Error("Request timed out"));
  }, timeout);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeoutId);
  }
};

    const callAPI = async (payload) => {
    if (selectedCelebration && payload.action !== 'landingSelection') {
      payload.time = selectedCelebration
    }

    const res = await fetchWithTimeout(webAppUrl, {
      method: 'POST',
      body: JSON.stringify(payload),
    })

    return res.json()
  }

   
const fetchData = async () => {
    setLoading(true)
  try {
    const response = await fetchWithTimeout(
      `${webAppUrl}?action=getMembersQuery`
    );

    const result = await response.json();

    if (result.status === "success") {
      setMembersQuery(result.data);
      //setLoading(false)
    } else {
      //setLoading(false)
      notify.error(result.message);
    }
  } catch (err) {
   // setLoading(false)
    notify.error(err.message);
  }
};
  
  

const handleChange = (e) => {
  const { name, value } = e.target;

  setForm((prev) => ({
    ...prev,
    [name]: value,
  }));
};

 const headers =
  membersQuery.length > 0
    ? Object.keys(membersQuery[0]).filter(k => k !== "_rowIndex")
    : [];
  // replicate the webAppUrl used in App.jsx
  

  const { search } = useLocation();
  const params = new URLSearchParams(search);
 // const time = params.get("time") || "";
 // const { notify } = useNotification();

   useEffect(() => {
      document.body.className = theme
      localStorage.setItem('theme', theme)
    }, [theme])

    useEffect(() => {
    fetchData();
}, []);

//get select options
  const getSelectOptions = (key) => {
    const k = key.trim().toLowerCase()
    switch (k) {
      case 'status':
        return STATUS_OPTIONS
      case 'celebration':
        return []
      case 'category':
        return CATEGORY_OPTIONS
      case 'marital_status':
        return MARITAL_OPTIONS
      case 'ministry':
        return MINISTRY_OPTIONS
      default:
        return null
    }
  }


//VineAttendance

  const [allData, setAllData] = useState([]);
  const [vines, setVines] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState(MONTHS[new Date().getMonth()]);
  const [selectedVine, setSelectedVine] = useState("");


  const [weekColumns, setWeekColumns] = useState([]);

  const [originalData, setOriginalData] = useState({});
  const [dirtyRows, setDirtyRows] = useState({});
  const [selectedWeek, setSelectedWeek] = useState("WEEK1");
  const [yearlyLoading, setYearlyLoading] = useState(false);
  const [excelLoading, setExcelLoading] = useState(false);
  const [excelReportType, setExcelReportType] = useState("");

  const handleExcelExport = async () => {
    if (!excelReportType) return;

    try {
      setExcelLoading(true);

      switch (excelReportType) {
        case "vineWeekly":
          if (!selectedVine || members.length === 0) return;
          await Promise.resolve(
            exportVineWeeklyReportExcel({ family, members, selectedVine, vines, selectedMonth, selectedWeek })
          );
          return;
        case "centralWeekly":
          if (allData.length === 0) return;
          await Promise.resolve(
            exportCentralWeeklyReportExcel({ family, allData, selectedMonth, selectedWeek })
          );
          return;
        case "centralMonthly":
          if (allData.length === 0 || vines.length === 0) return;
          await Promise.resolve(
            exportCentralMonthlyReportExcel({ family, allData, selectedMonth })
          );
          return;
        case "centralYearlySummary":
          if (allData.length === 0 || vines.length === 0) return;
          await exportCentralYearlySummaryReportExcel({ family, allData, vines, webAppUrl });
          return;
        case "vineYearlySummary":
          if (!selectedVine || vines.length === 0) return;
          await exportCentralYearlySummaryReportExcel({ family, allData, vines, webAppUrl, selectedVine });
          return;
        case "vineYearly":
          if (vines.length === 0) return;
          await exportVineYearlyReportExcel({ family, webAppUrl, vines });
          return;
        default:
          return;
      }
    } finally {
      setExcelLoading(false);
    }
  };

  const handleSelectedVineAttendanceTotalsReport = async (sortBy, attendanceMode = "all") => {
    try {
      setYearlyLoading(true);
      await generateSelectedVineYearlyAttendanceTotalsReport({
        family,
        webAppUrl,
        vines,
        selectedVine,
        sortBy,
        attendanceMode,
      });
      notify?.success("Selected vine yearly attendance totals PDF generated");
    } catch (err) {
      console.error(err);
      notify?.error("Failed to generate selected vine yearly attendance totals PDF");
    } finally {
      setYearlyLoading(false);
    }
  };

  
const [currentPage, setCurrentPage] = useState(1);
const [searchMember, setSearchMember] = useState("");

  const [editBuffer, setEditBuffer] = useState({});
  const [saving, setSaving] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [newMemberForm, setNewMemberForm] = useState({ first_name: "", last_name: "", v_id: "" });



  useEffect(() => {
  setCurrentPage(1);
}, [selectedVine, selectedMonth]);


const getDiff = (id, updates) => {
  const original = originalData[id] || {};
  const diff = {};

  Object.keys(updates).forEach((key) => {
    if (updates[key] !== original[key]) {
      diff[key] = updates[key];
    }
  });

  return diff;
};

const fetchVines = async (signal) => {
  setLoading(true)
  const url =
    `${webAppUrl}?action=getVines&time=${encodeURIComponent(time || "")}` +
    `&month=${encodeURIComponent(selectedMonth)}`;

  const response = await fetch(url, {
    cache: "no-store",
    signal,
  });

  const result = await response.json();

  if (!response.ok || result.status !== "success") {
    throw new Error(result.message || "Unable to load vines");
  }
  //setLoading(false)

  return Array.isArray(result.data) ? result.data : [];
};

const fetchVineMembers = async (vineId) => {
  const url =
    `${webAppUrl}?action=getByVine&v_id=${encodeURIComponent(vineId)}` +
    `&time=${encodeURIComponent(time || "")}&month=${encodeURIComponent(selectedMonth)}`;
  const response = await fetchWithTimeout(url, { cache: "no-store" });
  const result = await response.json();

  if (!response.ok || result.status !== "success") {
    throw new Error(result.message || "Unable to load vine members");
  }

  return Array.isArray(result.data) ? result.data : [];
};

const setSelectedVineMembers = (rows) => {
  setMembers(rows);

  if (!rows.length) {
    setWeekColumns([]);
    setOriginalData({});
    setDirtyRows({});
    setEditBuffer({});
    return;
  }

  const rawKeys = Object.keys(rows[0]).map(key => String(key).trim());
  setWeekColumns(rawKeys.filter(key => /^WEEK/i.test(key.replace(/\s+/g, ""))));

  const originalMap = {};
  rows.forEach(row => {
    originalMap[row.id] = { ...row };
  });
  setOriginalData(originalMap);
  setDirtyRows({});
  setEditBuffer({});
};

  useEffect(() => {
  const controller = new AbortController();

  const loadAttendance = async () => {
    setLoading(true);

    try {
      console.log("🚀 Starting attendance load");

      // Fetch the full attendance data once and derive vines locally
      const allRows = await fetchAll(controller.signal);

      if (controller.signal.aborted) return;

      // Derive vines from the full data to avoid extra sheet reads
      const vinesMap = new Map();

      for (const row of allRows) {
        const isVine =
          row.is_vine === true ||
          row.is_vine === 1 ||
          String(row.is_vine).toLowerCase() === "true" ||
          String(row.is_vine).toLowerCase() === "yes" ||
          String(row.is_vine) === "1";

        if (!isVine) continue;

        const id = String(row.v_id || "").trim();
        if (!id || vinesMap.has(id)) continue;

        const firstName = String(row.first_name || "").trim();
        const lastName = String(row.last_name || "").trim();

        vinesMap.set(id, {
          id,
          name: `${firstName} ${lastName}`.trim() || `#${id}`,
        });
      }

      if (controller.signal.aborted) return;

      console.log("✅ Attendance load completed");
      notify.success("Vines loaded completely!");
      setLoading(false);

      setAllData(allRows);
      setSelectedVine("");
      setVines([...vinesMap.values()]);

    } catch (err) {
      if (err.name === "AbortError") {
        console.log("🛑 Attendance request aborted");
        
        return;
      }

      console.error("❌ Attendance load failed:", err);
       

      if (!controller.signal.aborted) {
        setVines([]);
        setAllData([]);
      }

    } finally {
      if (!controller.signal.aborted) {

      }
    }
  };

  loadAttendance();

  return () => {
    console.log("🧹 Cleaning up attendance request");
    controller.abort();
  };
}, [webAppUrl, time, selectedMonth]);

  const handleSelect = (e) => {
    const id = e.target.value;
    setSelectedVine(id);
  };

   useEffect(() => {
    document.body.className = theme;
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    if (!selectedVine) {
      setMembers([]);
      setWeekColumns([]);
      setOriginalData({});
      setDirtyRows({});
      setEditBuffer({});
      return;
    }

    let isMounted = true;

    setLoading(true);

    fetchVineMembers(selectedVine)
      .then((rows) => {
        if (!isMounted) return;

        if (!rows.length) {
          setMembers([]);
          setWeekColumns([]);
          return;
        }

        const rawKeys = Object.keys(rows[0]).map(k => String(k).trim());
        const weekCols = rawKeys.filter((k) => /^WEEK/i.test(k.replace(/\s+/g, "")));

        setWeekColumns(weekCols);
        setMembers(rows);

        const originalMap = {};
        rows.forEach((r) => {
          originalMap[r.id] = { ...r };
        });

        setOriginalData(originalMap);
        setDirtyRows({});
        setEditBuffer({});
      })
      .catch((err) => {
        console.error(err);
        if (isMounted) {
          setMembers([]);
          setWeekColumns([]);
          notify?.error(err.message || "Unable to load vine members");
        }
      })
      .finally(() => {
        setLoading(false);
        notify.success("Loaded Members Completely!")
      });

    return () => {
      isMounted = false;
    };
  }, [selectedVine, selectedMonth, webAppUrl, time]);

  const isChecked = (val) =>
    val === true ||
    val === 1 ||
    val === "1" ||
    String(val).toLowerCase() === "true" ||
    String(val).toLowerCase() === "yes";

  // Separate caregroup weeks from Sunday attendance weeks
 const careGroupWeeks = weekColumns.filter((wk) =>
  ["WEEK_1", "WEEK_2", "WEEK_3", "WEEK_4", "WEEK_5"].includes(wk)
);
  const sundayWeeks = weekColumns.filter((wk) => /^WEEK\d+$/i.test(wk));

  //hayo weeks
  const hayoEvangelismWeeks = weekColumns.filter((wk) => /^WEEK_EW/i.test(wk));
  //light house
  const lightHouseWeeks = weekColumns.filter((wk) => /^WEEK_LH/i.test(wk));
  //field caregroup
  const field_cgWeeks = weekColumns.filter((wk) => /^WEEK_FCG/i.test(wk));
  //field care disciples
  const field_cdWeeks = weekColumns.filter((wk) => /^WEEK_FCD/i.test(wk));
  //follow up
  const followUpWeeks = weekColumns.filter((wk) => /^WEEK_FU/i.test(wk));
  //reactivation
  const reactivationWeeks = weekColumns.filter((wk) => /^WEEK_R/i.test(wk));

  //children church
  const childrenChurchWeeks = weekColumns.filter((wk) => /^WEEK_CC/i.test(wk));
  
  //barangay outreach
  const barangayOutreachWeeks = weekColumns.filter((wk) => /^WEEK_BO/i.test(wk));

  //outreach disciple
  const outreachDiscipleWeeks = weekColumns.filter((wk) => /^WEEK_OD/i.test(wk));



  // =========================
  // 🔥 BUFFER HANDLER
  // =========================

    const selectedVineData = vines.find(
  vine => vine.id === String(selectedVine)
);

const formatDate = (date) => {
  if (!date) return "";

  return new Date(date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};


const handleAdd = async () => {
  setSaving(true)
  try {
   const dataToSend = {
  ...form,
  cg_leader: selectedVineData?.name || "",
};

  const res = await fetchWithTimeout(webAppUrl, {
  method: "POST",
  body: JSON.stringify({
    action: "addQuery",
    data: dataToSend,
  }),
});

    const result = await res.json();

    if (result.status === "success") {
      notify.success("Member added successfully!");
     
      setForm({
        last_name: "",
        first_name: "",
        contac: "",
        bday: "",
        address: "",
        status: "",
        celebration: "3PM CENTRAL",
        category: "",
        marital_status: "",
        wedding_anniv: "",
        ministry: "",
        cg_leader: selectedVineData?.name || "None",
      });
      setSaving(false)
      setShowForm(false);
    } else {
      setSaving(false)
      notify.error(result.message);
    }
  } catch (err) {
    setSaving(false)
    notify.error(err.message);
  } finally {
     await fetchData();
  }
};

const updateBuffer = (memberId, field, value) => {
  setEditBuffer((prev) => {
    const updated = {
      ...prev,
      [memberId]: {
        ...(prev[memberId] || {}),
        [field]: value
      }
    };

    // mark row as dirty
    setDirtyRows((d) => ({
      ...d,
      [memberId]: true
    }));

    return updated;
  });
};

  // =========================
  // 🚀 BATCH SAVE (NEW)
  // =========================

 const saveAllChanges = async () => {
  if (!Object.keys(editBuffer).length) return true;

  setSaving(true);

  try {
    const optimizedUpdates = {};

    Object.keys(editBuffer).forEach((id) => {
      const diff = getDiff(id, editBuffer[id]);

      if (Object.keys(diff).length > 0) {
        optimizedUpdates[id] = diff;
      }
    });

    const response = await fetchWithTimeout(webAppUrl, {
      method: "POST",
      body: JSON.stringify({
        action: "batchEdit",
        month: selectedMonth,
        updates: optimizedUpdates,
      }),
    });
    const result = await response.json();

    if (!response.ok || result.status !== "success") {
      throw new Error(result.message || "Failed to save changes");
    }

    const refreshed = await fetchVineMembers(selectedVine);

    setSelectedVineMembers(refreshed);
    setAllData(await fetchAll());
    setEditBuffer({});
    setDirtyRows({});

    notify?.success("Changes saved successfully");

    return true;
  } catch (err) {
    console.error(err);
    notify?.error("Failed to save changes");
    return false;
  } finally {
    setSaving(false);
  }
};

  const deleteMember = async (memberId, memberName) => {
  if (!window.confirm(`Are you sure you want to delete ${memberName}?`)) {
    return;
  }

  setSaving(true);
  try {
    const response = await fetchWithTimeout(webAppUrl, {
      method: "POST",
      body: JSON.stringify({
        action: "delete",
        id: memberId
      })
    });
    const result = await response.json();

    if (!response.ok || result.status !== "success") {
      throw new Error(result.message || "Failed to delete member");
    }

    const refreshed = await fetchVineMembers(selectedVine);
    setSelectedVineMembers(refreshed);
    setAllData(await fetchAll());
    notify?.success("Member deleted successfully");
  } catch (err) {
    console.error(err);
    notify?.error("Error deleting member");
  } finally {
    setSaving(false);
    setShowDeleteConfirm(null);
  }
};

 const addMember = async () => {
  if (!newMemberForm.first_name.trim()) {
    alert("Please enter at least a first name");
    return;
  }

  // Save pending edits first
if (Object.keys(editBuffer).length > 0) {
  notify?.success("Saving pending changes...");

  const saved = await saveAllChanges();

  if (!saved) return;
}

  setSaving(true);

  try {
    const response = await fetchWithTimeout(webAppUrl, {
      method: "POST",
      body: JSON.stringify({
        action: "add",
        month: selectedMonth,
        data: {
          v_id: selectedVine,
          first_name: newMemberForm.first_name,
          last_name: newMemberForm.last_name,
        },
      }),
    });
    const result = await response.json();

    if (!response.ok || result.status !== "success") {
      throw new Error(result.message || "Failed to add member");
    }

    setNewMemberForm({
      first_name: "",
      last_name: "",
      v_id: "",
    });

    const refreshed = await fetchVineMembers(selectedVine);
    setSelectedVineMembers(refreshed);
    setAllData(await fetchAll());

    notify?.success("Member added successfully");
 } catch (err) {
  console.error("Failed to add attendance member:", err);
  notify?.error(err.message || "Unable to add member");
} finally {
  setSaving(false);
}
};

const fetchAll = async (signal) => {
  const url =
    `${webAppUrl}?action=getAll${
      time ? `&time=${encodeURIComponent(time)}` : ""
    }&month=${encodeURIComponent(selectedMonth)}`;

  const res = await fetch(url, {
    cache: "no-store",
    signal,
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${res.statusText}`);
  }

  const json = await res.json();

  if (json.status !== "success") {
    throw new Error(json.message || "Attendance request failed");
  }

  const receivedData = Array.isArray(json.data)
    ? json.data
    : [];

  return receivedData;
};

  //Weekly Date Calculation
  const reportDateW1 = getSelectedWeekSunday(selectedMonth, 'WEEK1');
  const reportDateW2 = getSelectedWeekSunday(selectedMonth, 'WEEK2');
  const reportDateW3 = getSelectedWeekSunday(selectedMonth, 'WEEK3');
  const reportDateW4 = getSelectedWeekSunday(selectedMonth, 'WEEK4');
  const reportDateW5 = getSelectedWeekSunday(selectedMonth, 'WEEK5');

  const reportDates = {
  WEEK1: reportDateW1,
  WEEK2: reportDateW2,
  WEEK3: reportDateW3,
  WEEK4: reportDateW4,
  WEEK5: reportDateW5,
};

  // PAGINATION
// SEARCH FILTER
const filteredMembers = members.filter((member) => {
  const fullName =
    `${member.first_name || ""} ${member.last_name || ""}`.toLowerCase();

  return (
    fullName.includes(searchMember.toLowerCase()) ||
    String(member.id || "")
      .toLowerCase()
      .includes(searchMember.toLowerCase())
  );
});

// PAGINATION
const totalPages = Math.ceil(filteredMembers.length / itemsPerPage);

const paginatedMembers = filteredMembers.slice(
  (currentPage - 1) * itemsPerPage,
  currentPage * itemsPerPage
);

// for graphs
let YOUNG_WOMEN_VINES = [];
let YOUNG_MEN_VINES = [];
let MEN_VINES = [];
let WOMEN_VINES = [];

if (family === "3PM") {
  YOUNG_WOMEN_VINES = [1, 23, 244, 140];
  YOUNG_MEN_VINES = [76, 120, 167];
  MEN_VINES = [1230, 1361];
  WOMEN_VINES = [1236, 1255, 1283, 1360];
}

if (family === "8AM") {
YOUNG_WOMEN_VINES = [1, 70, 125, 146, 163];
  YOUNG_MEN_VINES = [404, 464, 484];
  MEN_VINES = [1230, 1361];
  WOMEN_VINES = [19, 205, 273, 288, 353, 370];
}

const weekFields = [
  "WEEK1",
  "WEEK2",
  "WEEK3",
  "WEEK4",
  "WEEK5",
];

const attendedThisMonth = (member) =>
  weekFields.some((week) => {
    const value = String(member[week] || "").trim().toUpperCase();

    return value.includes("ONLINE") || value.includes("ONSITE");
  });

const attendanceLabels = [
  "YOUNG MEN",
  "YOUNG WOMEN",
  "MEN",
  "WOMEN",
];

const attended = (member) => {
  const value = String(member[selectedWeek] || "").toUpperCase();

  if (attendanceFilter === "ONSITE")
    return value.includes("ONSITE");

  if (attendanceFilter === "ONLINE")
    return value.includes("ONLINE");

  return (
    value.includes("ONSITE") ||
    value.includes("ONLINE")
  );
};


const attendanceData = [
  allData.filter(
    (m) =>
      YOUNG_MEN_VINES.includes(Number(m.v_id)) &&
      attended(m)
  ).length,

  allData.filter(
    (m) =>
      YOUNG_WOMEN_VINES.includes(Number(m.v_id)) &&
      attended(m)
  ).length,

  allData.filter(
    (m) =>
      MEN_VINES.includes(Number(m.v_id)) &&
      attended(m)
  ).length,

  allData.filter(
    (m) =>
      WOMEN_VINES.includes(Number(m.v_id)) &&
      attended(m)
  ).length,
];

//per vines graph
const [selectedVineAttendance, setSelectedVineAttendance] = useState(null);
const vineAttendance = vines.map((vine) => ({
  id: vine.id,
  name: vine.name,
  value: allData.filter(
    (m) =>
      String(m.v_id) === String(vine.id) &&
      attended(m)
  ).length,
}));

const vineLabels = vineAttendance.map((v) => v.name);
const vineData = vineAttendance.map((v) => v.value);



const showVineAttendance = (vineId) => {
  console.log("Clicked vine:", vineId);

  const attendees = allData.filter((m) => {
    if (String(m.v_id) !== String(vineId)) return false;
    return attendedThisMonth(m);
  });


  const vine = vines.find((v) => String(v.id) === String(vineId));

  setSelectedVineAttendance({
    vine,
    attendees,
  });
};

//

  //console.log("Selected Week:", selectedWeek);
//console.log("Members:", members);

const getLeaderColor = (type) => {
  switch (String(type).trim().toLowerCase()) {
    case "vine":
      return "#2563eb"; // Blue

    case "cluster":
      return "orange"; // Red

    case "caregroup":
    case "careleader":
      return "#16a34a"; // Green

    default:
      return "transparent";
  }
};

const vineLeader = members.find(
  (m) => String(m.type).toLowerCase() === "vine"
);

const activities = [
  {
    label: "HAYO Evangelism",
    prefix: "WEEK_EW",
  },
  {
    label: "Lighthouse",
    prefix: "WEEK_LH",
  },
  {
    label: "Field Caregroup",
    prefix: "WEEK_FCG",
  },
  {
    label: "Field Care Disciples",
    prefix: "WEEK_FCD",
  },
  {
    label: "Follow Up",
    prefix: "WEEK_FU",
  },
  {
    label: "Reactivation",
    prefix: "WEEK_R",
  },
  {
    label: "Children Church",
    prefix: "WEEK_CC",
  },
   {
    label: "Barangay Outreach",
    prefix: "WEEK_BO",
  },
   {
    label: "Outreach Disciple",
    prefix: "WEEK_OD",
  },
  {
    label: "Remarks",
    prefix: "WEEK_RM",
  },
];


  return (
    <div className="vine-attendance" style={{ padding: 12,  borderRadius: 8 }}>
      
      {saving && (
        <div className="action-toast">
          <div className="spinner" />
          Saving...
        </div>
      )}

       {/* {loading && (
  <div className="loading-overlay">
    <div className="spinner" />
    <p>Processing...</p>
  </div>
)}
       */}
      <div className="vine-attendance__header">

         <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyItems: "center", gap: 4, border:  theme === "dark" ? "1px solid #374151" : "1px solid #d1d5db", padding: 6, borderRadius: 4 }}>
 
 <button
  onClick={() =>
    generateVineWeeklyReport({
      family,
      members,
      selectedVine,
      vines,
      weekColumns,
      selectedMonth,
      selectedWeek,
      notify,
    })
  }
  disabled={!selectedVine || members.length === 0}
  style={{
    background: "#071141",
    color: "#fff",
    padding: "8px 14px",
    borderRadius: 6,
    cursor: !selectedVine ? "not-allowed" : "pointer",
    marginLeft: 8,
  }}
>
  Generate Vine Weekly Report
</button>

<select
  value={selectedWeek}
  onChange={(e) => setSelectedWeek(e.target.value)}
  style={{ padding: "6px", borderRadius: 4, maxWidth: 200, marginLeft: 8 }}
>
  <option value="WEEK1">{reportDateW1}</option>
  <option value="WEEK2">{reportDateW2}</option>
  <option value="WEEK3">{reportDateW3}</option>
  <option value="WEEK4">{reportDateW4}</option>
  <option value="WEEK5">{reportDateW5}</option>
</select>
<button
//disabled={ members.length === 0}

  onClick={() =>
    generateCentralWeeklyReport({
      family,
      allData,   // 🔥 IMPORTANT: not members
      vines,
      selectedMonth,
      selectedWeek,
    })
  }
>
  
  Generate Central Weekly Report
</button>
</div>

     <button
     disabled={allData.length === 0 || vines.length === 0}
  onClick={() =>
    generateCentralMonthlyReport({
      family,
      allData,
      vines,
      selectedMonth,
      webAppUrl,
    })
  }
>
  Generate Central Monthly Report
</button>

      <button
  onClick={async () => {
    try {
      setYearlyLoading(true);

      await generateCentralYearlySummaryReport({
        family,
        allData,
        vines,
        webAppUrl,
      });

      notify?.success("Yearly summary report generated");
    } catch (err) {
      console.error(err);
      notify?.error("Failed to generate yearly summary report");
    } finally {
      setYearlyLoading(false);
    }
  }}
  disabled={yearlyLoading || loading || allData.length === 0 || vines.length === 0}
  style={{
    background: yearlyLoading ? "#555" : "#0f766e",
    color: "#fff",
    padding: "8px 14px",
    borderRadius: 6,
    cursor:
       yearlyLoading || allData.length === 0 || vines.length === 0 ? "not-allowed" : "pointer",
    marginLeft: 8,
  }}
>
  {yearlyLoading ? "Generating Summary..." : "Generate Yearly Summary Report"}
</button>

<button
  onClick={async () => {
    try {
      setYearlyLoading(true);

      await generateSelectedVineYearlySummaryReport({
        family,
        allData,
        vines,
        webAppUrl,
        selectedVine,
      });

      notify?.success("Selected vine yearly summary PDF generated");
    } catch (err) {
      console.error(err);
      notify?.error("Failed to generate selected vine yearly summary PDF");
    } finally {
      setYearlyLoading(false);
    }
  }}
  disabled={yearlyLoading || loading || !selectedVine || vines.length === 0}
  style={{
    background: yearlyLoading ? "#555" : "#0f766e",
    color: "#fff",
    padding: "8px 14px",
    borderRadius: 6,
    cursor: yearlyLoading || loading || !selectedVine || vines.length === 0 ? "not-allowed" : "pointer",
    marginLeft: 8,
  }}
>
  {yearlyLoading ? "Generating Vine Summary PDF..." : "Generate Selected Vine Yearly Summary PDF"}
</button>

      
<button
  onClick={async () => {
    try {
      setYearlyLoading(true);

      await generateVineYearlyReport({
        family,
        webAppUrl,
        vines,
      });

      notify?.success("Yearly report generated");
    } catch (err) {
      console.error(err);
      notify?.error("Failed to generate yearly report");
    } finally {
      setYearlyLoading(false);
    }
  }}
  disabled={yearlyLoading || loading}
  style={{
    background: yearlyLoading ? "#555" : "#0f766e",
    color: "#fff",
    padding: "8px 14px",
    borderRadius: 6,
    cursor:
       yearlyLoading ? "not-allowed" : "pointer",
    marginLeft: 8,
  }}
>
  {yearlyLoading ? "Generating Yearly Report..." : "Generate Yearly Report"}
</button>

<DropdownMenu>
  <DropdownMenuTrigger asChild>
    <button
      type="button"
      disabled={yearlyLoading || loading || !selectedVine || vines.length === 0}
      style={{
        background: yearlyLoading ? "#555" : "#0f766e",
        color: "#fff",
        padding: "8px 14px",
        borderRadius: 6,
        cursor: yearlyLoading || loading || !selectedVine || vines.length === 0 ? "not-allowed" : "pointer",
        marginLeft: 8,
      }}
    >
      {yearlyLoading ? "Generating..." : "Yearly Attendance Totals ▾"}
    </button>
  </DropdownMenuTrigger>
  <DropdownMenuContent align="start" className="min-w-64">
    <DropdownMenuItem onSelect={() => handleSelectedVineAttendanceTotalsReport("lastName")}>
      Onsite + online — alphabetical last name
    </DropdownMenuItem>
    <DropdownMenuItem onSelect={() => handleSelectedVineAttendanceTotalsReport("highestToLowest")}>
      Onsite + online — highest to lowest
    </DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem onSelect={() => handleSelectedVineAttendanceTotalsReport("lastName", "onsiteOnly")}>
      Onsite only — alphabetical last name
    </DropdownMenuItem>
    <DropdownMenuItem onSelect={() => handleSelectedVineAttendanceTotalsReport("highestToLowest", "onsiteOnly")}>
      Onsite only — highest to lowest
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>

          <button
  onClick={() => setShowQueryModal(true)}
  style={{
    padding: "10px 20px",
    fontWeight: "bold",
    marginLeft: 10,
  }}
>
  Open Registration Queue
</button>

 <button
  onClick={() => setShowGraph(!showGraph)}
  style={{
    padding: "10px 20px",
    fontWeight: "bold",
    marginLeft: 10,
  }}
>
  {showGraph ? "Hide Graph" : "Show Graph"}
</button>
<FaqButton />

<div style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: 8 }}>
  <select
    value={excelReportType}
    onChange={(e) => setExcelReportType(e.target.value)}
    style={{ padding: "8px 10px", borderRadius: 6, minWidth: 170 }}
  >
    <option value="">Export Excel</option>
    <option value="vineWeekly" disabled={!selectedVine || members.length === 0}>Vine Weekly Report</option>
    <option value="centralWeekly" disabled={allData.length === 0}>Central Weekly Report</option>
    <option value="centralMonthly" disabled={allData.length === 0 || vines.length === 0}>Central Monthly Report</option>
    <option value="centralYearlySummary" disabled={allData.length === 0 || vines.length === 0}>Yearly Summary Report</option>
    <option value="vineYearlySummary" disabled={!selectedVine || vines.length === 0}>Selected Vine Yearly Summary Report</option>
    <option value="vineYearly" disabled={vines.length === 0}>Yearly Vine Report</option>
  </select>
  <button
    onClick={handleExcelExport}
    disabled={excelLoading || !excelReportType || (excelReportType === "vineWeekly" && (!selectedVine || members.length === 0)) || (excelReportType === "centralWeekly" && allData.length === 0) || (excelReportType === "centralMonthly" && (allData.length === 0 || vines.length === 0)) || (excelReportType === "centralYearlySummary" && (allData.length === 0 || vines.length === 0)) || (excelReportType === "vineYearlySummary" && (!selectedVine || vines.length === 0)) || (excelReportType === "vineYearly" && vines.length === 0)}
    style={{
      background: excelLoading ? "#4b5563" : "#14532d",
      color: "#fff",
      padding: "8px 14px",
      borderRadius: 6,
      cursor:
        excelLoading || !excelReportType ||
        (excelReportType === "vineWeekly" && (!selectedVine || members.length === 0)) ||
        (excelReportType === "centralWeekly" && allData.length === 0) ||
        (excelReportType === "centralMonthly" && (allData.length === 0 || vines.length === 0)) ||
        (excelReportType === "centralYearlySummary" && (allData.length === 0 || vines.length === 0)) ||
        (excelReportType === "vineYearlySummary" && (!selectedVine || vines.length === 0)) ||
        (excelReportType === "vineYearly" && vines.length === 0)
          ? "not-allowed"
          : "pointer",
    }}
  >
    {excelLoading ? "Downloading..." : "Download"}
  </button>
</div>
      </div>
       
{showGraph && (

<div
    onClick={() => setShowGraph(false)}
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,.5)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 9990,
    }}
  >
    <div
      className="animationCard"
      onClick={(e) => e.stopPropagation()}
      style={{
        background: "var(--card)",
        color: "var(--foreground)",
        padding: 0,
        
        width: "min(1200px, 100vw)",
        maxHeight: "90vh",
        overflow: "auto",
        gap: 20,
        borderRadius: 10,
        display: "flex",
        flexDirection: "column",
      }}
    >
       <div
        style={{
          display: "flex",
          justifyContent: "end",
          alignItems: "center",
          marginBottom: 0,
        }}
      >
        <button
          onClick={() => setShowGraph(false)}
          style={{
            fontSize: 18,
            padding: "6px 12px",
            cursor: "pointer",
          }}
        >
          ✕
        </button>
        
        </div>
        <div className="text-center">
  <p style={{color: "var(--sidebar-active)"}} className="text-4xl font-extrabold">
    {allData.filter(attended).length}
  </p>
  <p className="text-md text-foreground mb-2">
    <strong>{attendanceFilter}</strong> Attendees for {getSelectedWeekSunday(selectedMonth, selectedWeek)}
  </p>
  <select
  value={selectedWeek}
  onChange={(e) => setSelectedWeek(e.target.value)}
  style={{ padding: "6px", borderRadius: 4, maxWidth: 200, marginLeft: 8 }}
>
  <option value="WEEK1">{reportDateW1}</option>
  <option value="WEEK2">{reportDateW2}</option>
  <option value="WEEK3">{reportDateW3}</option>
  <option value="WEEK4">{reportDateW4}</option>
  <option value="WEEK5">{reportDateW5}</option>
</select>
<select
  value={attendanceFilter}
  style={{ padding: "6px", borderRadius: 4, maxWidth: 200, marginLeft: 8 }}
  onChange={(e) => setAttendanceFilter(e.target.value)}
>
  <option value="ALL">Combined</option>
  <option value="ONSITE">Onsite</option>
  <option value="ONLINE">Online</option>
</select>
</div>
<StatsChart
  type="bar"
  title={`Monthly Attendance (${selectedMonth})`}
  labels={attendanceLabels}
  data={attendanceData}
/>

<StatsChart
  type="bar"
  title={`Monthly Attendance Per Vine (${selectedMonth})`}
  labels={vineLabels}
  data={vineData}
  onBarClick={(index) => {

  const vine = vineAttendance[index];

  if (!vine) return;

  showVineAttendance(vine.id);
}}
/>  
</div>
</div>
)}

{selectedVineAttendance && (
  <div
    onClick={() => setSelectedVineAttendance(null)}
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,.5)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 9990,
    }}
  >
    <div
      className="animationCard"
      onClick={(e) => e.stopPropagation()}
      style={{
        background: "var(--card)",
        color: "var(--foreground)",
        padding: 24,
        width: "min(900px, 95vw)",
        maxHeight: "90vh",
        overflow: "hidden",
        borderRadius: 10,
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 20,
        }}
      >
        <div>
          <h2 style={{ margin: 0 }}>
            {selectedVineAttendance.vine.name}
          </h2>

          <p
            style={{
              marginTop: 6,
              opacity: 0.8,
            }}
          >
            Total Attendance:{" "}
            <strong>
              {selectedVineAttendance.attendees.length}
            </strong>
          </p>
        </div>

        <button
          onClick={() => setSelectedVineAttendance(null)}
          style={{
            fontSize: 18,
            padding: "6px 12px",
            cursor: "pointer",
          }}
        >
          ✕
        </button>
      </div>

      {/* Table */}
      <div
  style={{
    overflowY: "auto",
    flex: 1,
    border: "1px solid var(--border)",
    borderRadius: 6,
  }}
>
  <table
    style={{
      width: "100%",
      borderCollapse: "collapse",
    }}
  >
    <thead>
      <tr>
        <th style={headerStyle}>#</th>
        <th style={headerStyle}>Name</th>

        {weekFields.map((week) => (
          <th key={week} style={headerStyle}>
            {week}
          </th>
        ))}
      </tr>
    </thead>

    <tbody>
      {selectedVineAttendance.attendees.map((m, index) => (
        <tr key={m.id}>
          <td style={cellStyle}>{index + 1}</td>

          <td style={cellStyle}>
            {m.first_name} {m.last_name}
          </td>

          {weekFields.map((week) => {
            const value = String(m[week] || "").trim();

            return (
              <td
                key={week}
                style={{
                  ...cellStyle,
                  textAlign: "center",
                  fontWeight:
                    value === "ONLINE" || value === "ONSITE"
                      ? "bold"
                      : "normal",
                  color:
                    value === "ONLINE"
                      ? "#2563eb"
                      : value === "ONSITE"
                      ? "#16a34a"
                      : "inherit",
                }}
              >
                {value || "-"}
              </td>
            );
          })}
        </tr>
      ))}
    </tbody>
  </table>
</div>

      {/* Footer */}
      <div
        style={{
          marginTop: 20,
          display: "flex",
          justifyContent: "flex-end",
        }}
      >
        
      </div>
    </div>
  </div>
)}
      
    

      {/* LOADING SPINNER */}
      {loading && (
        <LoadingSpinner title="Loading Attendance Data" />
      )}

      {showQueryModal && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,.5)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 9980,
    }}
  >
    <div
      style={{
        width: "90%",
        maxWidth: 1200,
        maxHeight: "85vh",
        overflow: "auto",
        background: theme === "dark" ? "#111827" : "#fff",
        color: theme === "dark" ? "#fff" : "#111",
        borderRadius: 10,
        padding: 20,
        boxShadow: "0 10px 30px rgba(0,0,0,.3)",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 15,
        }}
      >
        <h2 style={{ margin: 0, fontWeight: 'bold' }}>Registration Queue</h2>
       

        <button onClick={() => setShowQueryModal(false)}>
          ✕
        </button>
      </div>
       <button disabled={!selectedVine || members.length === 0} onClick={() => { resetForm(); setShowForm(true) }} style={{ padding: '10px 20px', cursor: !selectedVine ? "not-allowed" : "pointer", fontWeight: 'bold', marginBottom: 8 }} >
            Add Member Details on List
          </button>

      <input
        type="text"
        placeholder="Search member..."
        value={discipleSearch}
        onChange={(e) => setDiscipleSearch(e.target.value)}
        style={{
          width: "100%",
          padding: 10,
          marginBottom: 15,
          borderRadius: 6,
        }}
      />
<div
  style={{
    overflowX: "auto",
    maxHeight: "70vh",
    overflowY: "auto",
  }}
>
      <table
  style={{
    width: "100%",
    borderCollapse: "collapse",
  }}
>
  <thead>
    <tr>
      <th>#</th>
      <th>Last Name</th>
      <th>First Name</th>
      <th>Contact</th>
      <th>Birth Date</th>
      <th>Address</th>
      <th>Status</th>
      <th>Celebration</th>
      <th>Category</th>
      <th>Marital Status</th>
      <th>Wedding Anniversary</th>
      <th>Ministry</th>
      <th>CG Leader</th>
     
    </tr>
  </thead>

  <tbody>
    {membersQuery
      .filter((m) => {
        const search =
          `${m.last_name} ${m.first_name}`.toLowerCase();

        return search.includes(discipleSearch.toLowerCase());
      })
      .map((m) => (
        <tr key={m.id}>
          <td>{m.id}</td>
          <td>{m.last_name}</td>
          <td>{m.first_name}</td>
          <td>{m.contac}</td>
           <td>{formatDate(m.bday)}</td>
          <td>{m.address}</td>
          <td>{m.status}</td>
          <td>{m.celebration}</td>
          <td>{m.category}</td>
          <td>{m.marital_status}</td>
<td>{formatDate(m.wedding_anniv)}</td>
          <td>{m.ministry}</td>
          <td>{m.cg_leader}</td>

        </tr>
      ))}
  </tbody>
</table>
</div>
    </div>
  </div>
)}

         {showForm && (
  <div
    style={{
      position: "fixed",
      inset: 0,
      background: "rgba(0,0,0,.5)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 9990,
    }}
  >
    <div
      className="animationCard"
      style={{
        background: "var(--card)",
        color: "var(--text)",
        padding: 30,
        width: 500,
        maxHeight: "90vh",
        overflowY: "auto",
        borderRadius: 10,
      }}
    >
      <h2 style={{ textAlign: "center", fontWeight: 'bold', marginBottom: 8 }}>Add Member</h2>
      

      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>

        <div>
      <label style={{ display: "block", marginBottom: 5, fontWeight: 600 }}>
        Last Name
      </label>
      <input
        name="last_name"
        value={form.last_name}
        onChange={handleChange}
        placeholder="Enter last name"
      />
    </div>

    <div>
      <label style={{ display: "block", marginBottom: 5, fontWeight: 600 }}>
        First Name
      </label>
      <input
        name="first_name"
        value={form.first_name}
        onChange={handleChange}
        placeholder="Enter first name"
      />
    </div>

    <div>
      <label style={{ display: "block", marginBottom: 5, fontWeight: 600 }}>
        Contact
      </label>
      <input
        name="contac"
        value={form.contac}
        onChange={handleChange}
        placeholder="Enter contact number"
      />
    </div>

    <div>
      <label style={{ display: "block", marginBottom: 5, fontWeight: 600 }}>
        Birth Date
      </label>
      <input
        type="date"
        name="bday"
        value={form.bday}
        onChange={handleChange}
      />
    </div>

    <div>
      <label style={{ display: "block", marginBottom: 5, fontWeight: 600 }}>
        Address
      </label>
      <input
        name="address"
        value={form.address}
        onChange={handleChange}
        placeholder="Enter address"
      />
    </div>

    <div>
  <label style={{ display: "block", marginBottom: 5, fontWeight: 600 }}>
    Status
  </label>

  <select
    name="status"
    value={form.status}
    onChange={handleChange}
    style={{
      width: "100%",
      padding: "10px",
      borderRadius: 8,
      border: "1px solid #ccc",
    }}
  >
    <option value="">Select Status</option>

    {getSelectOptions("status")?.map((opt) => (
      <option key={opt} value={opt}>
        {opt}
      </option>
    ))}
  </select>
</div>

   <div>
  <label style={{ display: "block", marginBottom: 5, fontWeight: 600 }}>
    Celebration
  </label>

  <input
    name="celebration"
    value="3PM Central"
    disabled
    onChange={handleChange}
    style={{
      width: "100%",
      padding: "10px",
      borderRadius: 8,
      fontWeight: 'bold',
      border: "1px solid #ccc",
    }}
  >
   
  </input>
</div>

  <div>
  <label style={{ display: "block", marginBottom: 5, fontWeight: 600 }}>
    Category
  </label>

  <select
    name="category"
    value={form.category}
    onChange={handleChange}
    style={{
      width: "100%",
      padding: "10px",
      borderRadius: 8,
      border: "1px solid #ccc",
    }}
  >
    <option value="">Select Category</option>

    {getSelectOptions("category")?.map((opt) => (
      <option key={opt} value={opt}>
        {opt}
      </option>
    ))}
  </select>
</div>

  <div>
  <label style={{ display: "block", marginBottom: 5, fontWeight: 600 }}>
    Marital Status
  </label>

  <select
    name="marital_status"
    value={form.marital_status}
    onChange={handleChange}
    style={{
      width: "100%",
      padding: "10px",
      borderRadius: 8,
      border: "1px solid #ccc",
    }}
  >
    <option value="">Select Marital Status</option>

    {getSelectOptions("marital_status")?.map((opt) => (
      <option key={opt} value={opt}>
        {opt}
      </option>
    ))}
  </select>
</div>

    <div>
      <label style={{ display: "block", marginBottom: 5, fontWeight: 600 }}>
        Wedding Anniversary
      </label>
      <input
        type="date"
        name="wedding_anniv"
        value={form.wedding_anniv}
        onChange={handleChange}
      />
    </div>

  <div>
  <label style={{ display: "block", marginBottom: 5, fontWeight: 600 }}>
    Ministry
  </label>

  <select
    name="ministry"
    value={form.ministry}
    onChange={handleChange}
    style={{
      width: "100%",
      padding: "10px",
      borderRadius: 8,
      border: "1px solid #ccc",
    }}
  >
    <option value="">Select Ministry</option>

    {getSelectOptions("ministry")?.map((opt) => (
      <option key={opt} value={opt}>
        {opt}
      </option>
    ))}
  </select>
</div>

    <div>
      <label style={{ display: "block", marginBottom: 5, fontWeight: 600 }}>
        Care Group Leader
      </label>
      <input
        name="cg_leader"
        disabled
        style={{fontWeight: 'bold'}}
        value={selectedVineData?.name || ""}
        onChange={handleChange}
        placeholder="Enter care group leader"
      />
    </div>

    <div
      style={{
        display: "flex",
        justifyContent: "flex-end",
        gap: 10,
        marginTop: 20,
      }}
    >
      <button onClick={handleAdd} disabled={saving}>
        {saving ? "Adding..." : "Add Member"}
      </button>

      <button onClick={resetForm}>
        Cancel
      </button>
    
        </div>
      </div>
    </div>
  </div>
)}

  <div style={{ display: 'flex',  flexWrap: 'wrap', borderBottom: '10px solid var(--foreground)', marginBottom: 20, paddingBottom: 10, gap: 12 }}>
        </div>
        <p><strong>Select Month</strong></p>
 {/* MONTH DROPDOWN */}
<div style={{ marginTop:8, }} className="vine-attendance__month-dropdown mb-3">
  <select
    value={selectedMonth}
    onChange={(e) => {
      const month = e.target.value;
      setSelectedMonth(month);
      setSelectedVine("");
      setMembers([]);
      setWeekColumns([]);
      setEditBuffer({});
    }}
    className="
      px-3 py-2 text-sm rounded-lg border
      bg-white dark:bg-zinc-900
      border-gray-300 dark:border-zinc-700
      text-gray-700 dark:text-gray-200
      shadow-sm
      focus:outline-none focus:ring-2 focus:ring-blue-500
      cursor-pointer
    "
  >
    {MONTHS.map((month) => (
      <option key={month} value={month}>
        {month}
      </option>
    ))}
  </select>
</div>
<p><strong>Select Vine</strong></p>
 <div className="vine-attendance__controls" style={{ display: "flex", gap: 8,marginTop:8, marginBottom: 12, flexWrap: "wrap" }}>
        <select value={selectedVine} onChange={handleSelect} disabled={loading}>
          <option value="">
            {loading ? "-- Loading vines --" : "-- Select Vine --"}
          </option>
          {vines.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name} (ID: {v.id})
            </option>
          ))}
        </select>
        
      </div>
  <div style={{ display: 'flex',  flexWrap: 'wrap', borderBottom: '10px solid var(--foreground)', marginBottom: 20, paddingBottom: 10, gap: 12 }}>
        </div>
      {/* CONTROLS */}
      
      {/* ADD MEMBER FORM */}
      {selectedVine && members.length > 0 && !loading &&(
        <div style={{ 
          marginBottom: 16, 
          marginTop: 16,
          padding: 12, 
          border: "2px solid var(--border)",
          borderRadius: 4,
        }}>
          <h4 style={{ marginTop: 0, marginBottom: 8, fontWeight: 'bold' }}>Add New Member on Attendance</h4>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", flexDirection: "column" }}>
            <div style={{display: "flex", gap: 8, textWrap: "nowrap", justifyContent: "center", alignItems: "center"}}>
            <label>Vine Id:</label>
            <input
              type="text"
              placeholder="Vine ID"
              value={selectedVine}
              disabled
              onChange={(e) => setNewMemberForm({ ...newMemberForm, v_id: e.target.value })}
              style={{ padding: "2px 4px", borderRadius: 4, backgroundColor: "var(--border)", color: "red"}}
            />
            </div>
            <div style={{display: "flex", gap: 8, textWrap: "nowrap", justifyContent: "center", alignItems: "center"}}>
            <label>First Name:</label>
            <input
              type="text"
              placeholder="First Name"
              value={newMemberForm.first_name}
              onChange={(e) => setNewMemberForm({ ...newMemberForm, first_name: e.target.value })}
              style={{ padding: "6px 8px", borderRadius: 4,}}
            />
            </div>
            <div style={{display: "flex", gap: 8, textWrap: "nowrap", justifyContent: "center", alignItems: "center"}}>
            <label>Last Name:</label>
            <input
              type="text"
              placeholder="Last Name"
              value={newMemberForm.last_name}
              onChange={(e) => setNewMemberForm({ ...newMemberForm, last_name: e.target.value })}
              style={{ padding: "6px 8px", borderRadius: 4,}}
            />
            </div>
            <button
              onClick={addMember}
              disabled={saving}
              style={{
                background: "green",
                color: "white",
                padding: "6px 12px",
                borderRadius: 4,
                cursor: saving ? "not-allowed" : "pointer"
              }}
            >
              Add Member
            </button>
          </div>
        </div>
      )}

      
      <div
  style={{
    display: "flex",
    alignItems: "center",
    marginBottom: 12,
    gap: 8,
    flexWrap: "wrap",
  }}
>
  <span
    style={{
      fontSize: 25,
      lineHeight: 1,
      margin: 0,
      display: "flex",
      alignItems: "center",
    }}
  >
    ⌕
  </span>

  <input
    type="text"
    placeholder="Search member..."
    value={searchMember}
    onChange={(e) => {
      setSearchMember(e.target.value);
      setCurrentPage(1);
    }}
    style={{
      padding: "6px 10px",
      borderRadius: 4,
      marginTop: 10,
      border: "1px solid green",
      minWidth: 220,
      maxWidth: "30%",
    }}
  />


</div>
      {members.length > 0 && !loading && (
        <div
          className="vine-attendance__table-wrap"
          style={{
            width: "100%",
            overflowX: "auto",
            overflowY: "auto",
            maxHeight: "calc(100vh - 10px)",
            border: "1px solid var(--border)",
            borderRadius: 8,
            padding: 4,
           
          }}
        >
          
          
          <table
            className="vine-attendance__table"
            style={{ width: "100%", borderCollapse: "collapse" }}
          >
            <thead>
              <tr>
                <th
                  style={{
                    padding: 8,
                    textAlign: "left",
                    position: "sticky",
                    top: -5,
                    zIndex: 4,
                   
                   
                  }}
                >
                  
                </th>
                <th
                  style={{
                    padding: 8,
                    textAlign: "left",
                    minWidth: 180,
                    position: "sticky",
                    top: -5,
                    zIndex: 3,
   
                  }}
                >
                  
                </th>
                <th
                  style={{
                    padding: 8,
                    textAlign: "left",
                    minWidth: 180,
                    position: "sticky",
                    top: -5,
                    zIndex: 3,
                 
                  }}
                >
                  
                </th>

                {sundayWeeks.length > 0 && (
                  <th
                    colSpan={sundayWeeks.length}
                    style={{
                      padding: 8,
                      textAlign: "center",
                      position: "sticky",
                      top: -5,
                      zIndex: 3,
                  
                    }}
                  >
                    Sunday Attendance
                  </th>
                )}
                {careGroupWeeks.length > 0 && (
                  <th
                    colSpan={careGroupWeeks.length}
                    style={{
                      padding: 8,
                      textAlign: "center",
                      position: "sticky",
                      top: -5,
                      zIndex: 3,
                    
                    }}
                  >
                    Caregroup
                  </th>
                )}
                <th
                  colSpan={timerFields.length}
                  style={{
                    padding: 8,
                    textAlign: "center",
                    position: "sticky",
                    top: -5,
                    zIndex: 3,
                    
                  }}
                >
                  New Comers
                </th>
                {powerfilledBaptismFields.length > 0 && (
                  <th
                    colSpan={powerfilledBaptismFields.length}
                    style={{
                      padding: 8,
                      textAlign: "center",
                      position: "sticky",
                      top: -5,
                      zIndex: 3,
                     
                    }}
                  >
                    Status
                  </th>
                )}

                <th
                colSpan={2}
                  style={{
                    padding: 8,
                    textAlign: "center",
                    position: "sticky",
                    top: -5,
                    zIndex: 3,
                    
                  }}
                >
                  Member Info
                </th>
                
              </tr>
              <tr>
                <th
                  style={{
                    padding: 8,
                    position: "sticky",
                    top: 28,
                    left: -10,
                    zIndex: 7,
                    
                  }}
                >ID</th>
                <th
                  style={{
                    padding: 8,
                    minWidth: 180,
                    position: "sticky",
                    top: 28,
                    zIndex: 3,
                  
                  }}
                >Last Name</th>
                <th
                  style={{
                    padding: 8,
                    minWidth: 180,
                    position: "sticky",
                    top: 28,
                    zIndex: 2,
                   
                  }}
                >First Name</th>
                {Object.values(reportDates).map((wk) => (
                  <th
                    key={wk}
                    style={{
                      padding: 8,
                      textAlign: "center",
                      fontSize: "12px",
                      position: "sticky",
                      top: 28,
                      zIndex: 2,
                      
                    }}
                  >
                    {wk}
                  </th>
                ))}

                {Object.values(reportDates).map((wk) => (
                  <th
                    key={wk}
                    style={{
                      padding: 8,
                      textAlign: "center",
                      fontSize: "12px",
                      position: "sticky",
                      top: 28,
                     
                      zIndex: 2,
                     
                    }}
                  >
                    {wk}
                  </th>
                ))}

                {timerFields.map((field) => (
                  <th
                    key={field}
                    style={{
                      padding: 8,
                      textAlign: "center",
                      fontSize: "12px",
                      position: "sticky",
                      top: 28,
                      zIndex: 2,
                     
                 
                    }}
                  >
                    {field}
                  </th>
                ))}

                {powerfilledBaptismFields.map((field) => (
                  <th
                    key={field}
                    style={{
                      padding: 8,
                      textAlign: "center",
                      fontSize: "12px",
                      position: "sticky",
                      top: 28,
                      zIndex: 2,
                     
                   
                    }}
                  >
                    {field}
                  </th>
                ))}

                

                 <th
  style={{
    padding: 8,
    textAlign: "center",
    position: "sticky",
    top: 28,
    zIndex: 2,
  }}
>
  Registered
</th>

<th
  style={{
    padding: 8,
    textAlign: "center",
    position: "sticky",
    top: 28,
    zIndex: 2,
  }}
>
  Type of Leader
</th>
<th
                  style={{
                    padding: 8,
                    position: "sticky",
                    top: 28,
                    zIndex: 2,
                   
                   
                  }}
                >Action</th>
              </tr>
            </thead>

          <tbody>
            {paginatedMembers.map((m) => {
              const borderColor = getLeaderColor(m.type);

              return (
                <tr
                  key={m.id}
                 
                >
                  <td style={{ padding: 8,
                left: -10,
                   background: theme === "dark" ? "#111827" : "#fff",
                    color: theme === "dark" ? "#f8fafc" : "#111",
                    
                    borderBottom: theme === "dark" ? "1px solid #374151" : "1px solid #d1d5db"
                 }} data-label="ID">{m.id}</td>

                <td style={{ padding: 8, minWidth: 180 }} data-label="Last Name">
                  <input
                    type="text"
                    placeholder="Last Name"
                    value={editBuffer[m.id]?.last_name ?? m.last_name ?? ""}
                    onChange={(e) => updateBuffer(m.id, "last_name", e.target.value)}
                    style={{
                      width: "100%",
                      minWidth: 160,
                      padding: "6px 8px",
                       borderLeft: `4px solid ${borderColor}`,
                      borderRadius: 4,
                      boxSizing: "border-box"
                    }}
                  />
                </td>

                <td style={{ padding: 8, minWidth: 180 }} data-label="First Name">
                  <input
                    type="text"
                    placeholder="First Name"
                    value={editBuffer[m.id]?.first_name ?? m.first_name ?? ""}
                    onChange={(e) => updateBuffer(m.id, "first_name", e.target.value)}
                    style={{
                      width: "100%",
                      minWidth: 160,
                      padding: "6px 8px",
                      borderRadius: 4,
                      boxSizing: "border-box"
                    }}
                  />
                </td>

                {/* SUNDAY WEEKS - DROPDOWNS (ONLINE/ONSITE) */}
                {sundayWeeks.map((wk) => {
  const attendanceValue =
    editBuffer[m.id]?.[wk] ?? m[wk] ?? "";

  return (
    <td
      key={wk}
      style={{
        textAlign: "center",
        padding: 8,
      }}
    >
      <select
        value={attendanceValue}
        onChange={(e) =>
          updateBuffer(m.id, wk, e.target.value)
        }
        style={{
          padding: "4px 6px",
          borderRadius: 4,
          minWidth: 90,
          fontWeight: "bold",

          backgroundColor:
            attendanceValue === "ONLINE"
              ? "#2563eb" // blue
              : attendanceValue === "ONSITE"
              ? "#16a34a" // green
              : "",

          color:
            attendanceValue
              ? "white"
              : "inherit",
        }}
      >
        <option value="">--</option>
        <option value="ONLINE">ONLINE</option>
        <option value="ONSITE">ONSITE</option>
      </select>
    </td>
  );
})}

                 {/* CAREGROUP WEEKS - CHECKBOXES */}
                {careGroupWeeks.map((wk) => (
                  <td key={wk} style={{ textAlign: "center", padding: 8 }} data-label={wk}>
                    <input
                      type="checkbox"
                      checked={editBuffer[m.id]?.[wk] !== undefined ? editBuffer[m.id]?.[wk] : isChecked(m[wk])}
                      onChange={(e) => updateBuffer(m.id, wk, e.target.checked)}
                    />
                  </td>
                ))}

                {/* TIMER DROPDOWNS */}
{timerFields.map((field) => (
  <td
    key={field}
    style={{ textAlign: "center", padding: 8 }}
    data-label={field}
  >
    <select
      value={editBuffer[m.id]?.[field] ?? m[field] ?? ""}
      onChange={(e) => updateBuffer(m.id, field, e.target.value)}
      style={{
        padding: "4px 6px",
        borderRadius: 4,
        minWidth: 90
      }}
    >
      <option value="">--</option>

     {weekOptions.map((week) => (
  <option key={week} value={week}>
    {reportDates[week]}
  </option>
))}
    </select>
  </td>
))}

                {powerfilledBaptismFields.map((field) => (
  <td key={field} style={{ textAlign: "center", padding: 8 }}>
    <select
      value={editBuffer[m.id]?.[field] ?? m[field] ?? ""}
      onChange={(e) => updateBuffer(m.id, field, e.target.value)}
      style={{
        padding: "4px 6px",
        borderRadius: 4,
        minWidth: 90
      }}
    >
      <option value="">--</option>
     {weekOptions.map((week) => (
  <option key={week} value={week}>
    {reportDates[week]}
  </option>
))}
    </select>
  </td>
))}

             
                
    <td style={{ textAlign: "center", padding: 8 }}>
  <input
    type="checkbox"
    checked={
      editBuffer[m.id]?.is_reg !== undefined
        ? editBuffer[m.id].is_reg
        : isChecked(m.is_reg)
    }
    onChange={(e) =>
      updateBuffer(m.id, "is_reg", e.target.checked)
    }
  />
</td>

<td style={{ padding: 8 }}>
  <select
    value={editBuffer[m.id]?.type ?? m.type ?? ""}
    onChange={(e) =>
      updateBuffer(m.id, "type", e.target.value)
    }
    style={{
      width: "100%",
      padding: "6px",
      borderRadius: 4,
    }}
  >
    <option value="">--</option>
    <option value="vine">Vine Leader</option>
    <option value="cluster">Cluster Leader</option>
    <option value="careleader">Care Leader</option>
  </select>
</td>

   {/* DELETE BUTTON */}
                <td style={{ textAlign: "center", padding: 8, }}>
                  <button
                    onClick={() => deleteMember(m.id, `${m.first_name} ${m.last_name}`)}
                    disabled={saving}
                    style={{
                      background: "#ff4444",
                      color: "white",
                      padding: "4px 8px",
                      borderRadius: 4,
                      border: "none",
                      cursor: saving ? "not-allowed" : "pointer",
                      fontSize: "12px"
                    }}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            )})}
          </tbody>
          
        </table>
      </div>
      
      )}
      {/* PAGINATION */}
      <div>
        
      </div>
<div
  style={{
    display: "flex",
    justifyContent: "end",
    alignItems: "center",

    gap: 8,
    
    marginTop: 12,
    padding: 10,
    flexWrap: "wrap"
  }}
>
  <div style={{display: 'flex', flexDirection: 'row',justifyItems: 'center', alignItems: "center", gap: 10, marginRight: 10}}>
    <span
    style={{
      textWrap: 'nowrap',
      lineHeight: 1,
      fontWeight: 'bold',
    }}
  >
    Members Per Page
  </span>

  <select
    value={itemsPerPage}
    onChange={(e) => {
      setItemsPerPage(Number(e.target.value));
      setCurrentPage(1);
    }}
    style={{
      padding: "6px 10px",
      minWidth: '60px',
      borderRadius: 4,
      border: "1px solid green",
      cursor: "pointer",
    }}
  >
    {[10, 20, 30, 40, 50, 60, 70, 80, 90, 100].map((num) => (
      <option key={num} value={num}>
        {num}
      </option>
    ))}
  </select>
  </div>
 <span style={{fontWeight: 'bold',}}>
  Page {currentPage} of {totalPages}
  </span>
  <button
    onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
    disabled={currentPage === 1}
    style={{
      padding: "6px 12px",
      borderRadius: 4,
      cursor: currentPage === 1 ? "not-allowed" : "pointer"
    }}
  >
    Previous
  </button>

  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
    <button
      key={page}
      onClick={() => setCurrentPage(page)}
      style={{
        padding: "6px 12px",
        borderRadius: 4,
        fontWeight: currentPage === page ? "bold" : "normal",
        border:
          currentPage === page
            ? "2px solid #2563eb"
            : "1px solid #ccc",
        cursor: "pointer"
      }}
    >
      {page}
    </button>
  ))}

  <button
    onClick={() =>
      setCurrentPage((p) => Math.min(p + 1, totalPages))
    }
    disabled={currentPage === totalPages}
    style={{
      padding: "6px 12px",
      borderRadius: 4,
      cursor:
        currentPage === totalPages ? "not-allowed" : "pointer"
    }}
  >
    Next
  </button>
 
</div>

<div style={{display: 'flex', flexDirection: 'column',
  padding: 8, borderRadius: 4, overflowX: "auto",
    width: "100%",
  marginTop: 12}}>

 <table className="border-collapse border w-full"
 style={{
      minWidth: "700px", // adjust as needed
      borderCollapse: "collapse",
    }}
 >
 <thead>
  <tr>
    <th
    style={{
    position: "sticky",
    left: -8,
    
    zIndex: 1000,
    minWidth: 180,
    whiteSpace: "nowrap",
    border: "1px solid #ddd",
  }}
    >Activity</th>

   {Object.values(reportDates).map((wk) => (
                  <th
                    key={wk}
                  >
                    {wk}
                  </th>
                ))}
  </tr>
  
</thead>

  <tbody>
  {vineLeader && !loading &&
    activities
  .filter((activity) => activity.label !== "Remarks")
  .map(({ label, prefix }) => (
      <tr key={prefix}>
        <td
  style={{
    position: "sticky",
    left: -8,
    background: "#fff",
    zIndex: 1000,
    fontWeight: "bold",
    minWidth: 180,
    whiteSpace: "nowrap",
    border: "1px solid #ddd",
  }}
>
  {label}
</td>

        {[1,2,3,4,5].map((i) => (
          <td key={i}>
            <input
              type="number"
              min="0"
              value={
                editBuffer[vineLeader.id]?.[`${prefix}${i}`] ??
                vineLeader[`${prefix}${i}`] ??
                ""
              }
              onChange={(e) =>
                updateBuffer(
                  vineLeader.id,
                  `${prefix}${i}`,
                  e.target.value
                )
              }
              style={{
                width: 100,
                textAlign: "center",
              }}
            />
          </td>
        ))}
      </tr>
      
    ))}
    
</tbody>

</table>
{vineLeader && !loading && (
<div
  style={{
    marginTop: 20,
    padding: 16,
    border: "1px solid #ddd",
    borderRadius: 8,
    backgroundColor: "#fff",
  }}
>
  <div className="flex flex-row items-center gap-5 mb-5">
  <select
  value={selectedWeek}
  onChange={(e) => setSelectedWeek(e.target.value)}
  style={{ padding: "6px", borderRadius: 4, maxWidth: 200, marginLeft: 8 }}
>
  <option value="WEEK1">{reportDateW1}</option>
  <option value="WEEK2">{reportDateW2}</option>
  <option value="WEEK3">{reportDateW3}</option>
  <option value="WEEK4">{reportDateW4}</option>
  <option value="WEEK5">{reportDateW5}</option>
</select>

  <label
    style={{
      display: "block",
      fontWeight: "bold",
      marginBottom: 8,
    }}
  >
    Remarks for {getSelectedWeekSunday(selectedMonth, selectedWeek)} Report
  </label>

  </div>

  <textarea
    value={
      editBuffer[vineLeader.id]?.[
        `WEEK_RM${selectedWeek.replace("WEEK", "")}`
      ] ??
      vineLeader[
        `WEEK_RM${selectedWeek.replace("WEEK", "")}`
      ] ??
      ""
    }
    onChange={(e) =>
      updateBuffer(
        vineLeader.id,
        `WEEK_RM${selectedWeek.replace("WEEK", "")}`,
        e.target.value
      )
    }
    placeholder={`Enter remarks for ${selectedWeek}...`}
    rows={5}
    style={{
      width: "100%",
      resize: "vertical",
      padding: 10,
      boxSizing: "border-box",
      fontFamily: "inherit",
      fontSize: 14,
    }}
  />
</div>
)}

</div>
      <div style={{ display: "flex", gap: 8, marginTop: 12, display: "flex", justifyContent: "flex-end" }}>
       <button
          onClick={() => {
            setSelectedVine("");
            setMembers([]);
            setWeekColumns([]);
            setEditBuffer({});
          }}
        >
          Clear
        </button>

        {/* SAVE ALL BUTTON */}
        <button
          onClick={saveAllChanges}
          disabled={saving}
          style={{
            background: "green",
            color: "white",
            padding: "6px 10px",
            borderRadius: 4,
            cursor: saving ? "not-allowed" : "pointer"
          }}
        >
          {saving ? "Saving..." : "Save All Changes"}
        </button>
        </div>
    </div>
  );
}