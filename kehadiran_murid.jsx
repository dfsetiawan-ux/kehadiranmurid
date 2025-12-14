import { useState, useEffect } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const printStyles = `
@media print {
  body { background: white; }
  button, select, input { display: none !important; }
  .print-area { display: block; }
  .no-print { display: none !important; }
  .print-card { box-shadow: none !important; border: 1px solid #000; }
}
`;

export default function KehadiranSiswaApp() {
  const [namaSekolah, setNamaSekolah] = useState("");
  const [tahunPelajaran, setTahunPelajaran] = useState("");
  const [semester, setSemester] = useState("1");
  const [kelas, setKelas] = useState("7-A");
  const daftarKelas = ["7-A", "7-B", "8-A", "8-B", "9"];
  const [tanggal, setTanggal] = useState("");

  const [rekap, setRekap] = useState({});

  const [dataKelas, setDataKelas] = useState({
    "7-A": [{ no: 1, nama: "", sakit: false, izin: false, alpa: false }],
    "7-B": [{ no: 1, nama: "", sakit: false, izin: false, alpa: false }],
    "8-A": [{ no: 1, nama: "", sakit: false, izin: false, alpa: false }],
    "8-B": [{ no: 1, nama: "", sakit: false, izin: false, alpa: false }],
    "9": [{ no: 1, nama: "", sakit: false, izin: false, alpa: false }],
  });

  const students = dataKelas[kelas];

  useEffect(() => {
    const payload = { namaSekolah, tahunPelajaran, semester, dataKelas, rekap };
    localStorage.setItem("kehadiran-data", JSON.stringify(payload));
  }, [namaSekolah, tahunPelajaran, semester, dataKelas, rekap]);

  useEffect(() => {
    const saved = localStorage.getItem("kehadiran-data");
    if (saved) {
      const p = JSON.parse(saved);
      setNamaSekolah(p.namaSekolah || "");
      setTahunPelajaran(p.tahunPelajaran || "");
      setSemester(p.semester || "1");
      setDataKelas(p.dataKelas || dataKelas);
      setRekap(p.rekap || {});
    }
  }, []);

  const updateStatus = (index, field) => {
    if (!tanggal) {
      alert("Tanggal belum dipilih");
      return;
    }

    const bulan = tanggal.slice(0, 7);

    setDataKelas((prevData) => {
      const updated = [...prevData[kelas]];
      const prev = updated[index];

      setRekap((prevRekap) => {
        const kelasRekap = prevRekap[kelas] || {};
        const current = kelasRekap[bulan] || { hadir: 0, sakit: 0, izin: 0, alpa: 0 };
        const next = { ...current };

        if (prev.sakit) next.sakit--;
        if (prev.izin) next.izin--;
        if (prev.alpa) next.alpa--;

        if (!prev[field]) {
          if (field === "sakit") next.sakit++;
          if (field === "izin") next.izin++;
          if (field === "alpa") next.alpa++;
        }

        const totalMurid = prevData[kelas].length;
        next.hadir = Math.max(0, totalMurid - next.sakit - next.izin - next.alpa);

        return {
          ...prevRekap,
          [kelas]: { ...kelasRekap, [bulan]: next },
        };
      });

      updated[index] = {
        ...prev,
        sakit: field === "sakit" ? !prev.sakit : false,
        izin: field === "izin" ? !prev.izin : false,
        alpa: field === "alpa" ? !prev.alpa : false,
      };

      return { ...prevData, [kelas]: updated };
    });
  };

  const tambahMurid = () => {
    setDataKelas((prev) => {
      const list = prev[kelas];
      return {
        ...prev,
        [kelas]: [...list, { no: list.length + 1, nama: "", sakit: false, izin: false, alpa: false }],
      };
    });
  };

  const exportExcel = () => {
    if (!tanggal) {
      alert("Tanggal belum dipilih");
      return;
    }

    const wb = XLSX.utils.book_new();
    daftarKelas.forEach((kls) => {
      const murid = dataKelas[kls] || [];
      const rows = murid.map((m) => ({
        No: m.no,
        Nama: m.nama,
        Hadir: !m.sakit && !m.izin && !m.alpa ? 1 : 0,
        Sakit: m.sakit ? 1 : 0,
        Izin: m.izin ? 1 : 0,
        Alpa: m.alpa ? 1 : 0,
      }));
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, kls);
    });

    XLSX.writeFile(wb, "Rekap_Kehadiran_Murid.xlsx");
  };

  const grafikData = Object.entries(rekap[kelas] || {}).map(([bulan, d]) => ({
    bulan,
    Hadir: d.hadir || 0,
    Sakit: d.sakit || 0,
    Izin: d.izin || 0,
    Alpa: d.alpa || 0,
  }));

  return (
    <>
      <style>{printStyles}</style>
      <div className="min-h-screen bg-gray-100 p-4 print-area">
        <div className="text-center mb-4">
          <h1 className="font-bold">KEHADIRAN MURID</h1>
          {namaSekolah && <p>{namaSekolah}</p>}
          {tahunPelajaran && <p>Tahun {tahunPelajaran} – Semester {semester}</p>}
        </div>

        <div className="no-print space-y-2 bg-white p-3 rounded-xl shadow">
          <Input placeholder="Nama Sekolah" value={namaSekolah} onChange={(e) => setNamaSekolah(e.target.value)} />
          <Input placeholder="Tahun Pelajaran" value={tahunPelajaran} onChange={(e) => setTahunPelajaran(e.target.value)} />
          <select className="w-full border p-2" value={semester} onChange={(e) => setSemester(e.target.value)}>
            {["1", "2", "3", "4", "5", "6"].map((s) => <option key={s} value={s}>Semester {s}</option>)}
          </select>
          <Input type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
          <select className="w-full border p-2" value={kelas} onChange={(e) => setKelas(e.target.value)}>
            {daftarKelas.map((k) => <option key={k}>{k}</option>)}
          </select>
        </div>

        <div className="no-print mt-3">
          <Button onClick={tambahMurid}>➕ Tambah Murid</Button>
        </div>

        <Card className="mt-4 print-card">
          <CardContent>
            {students.map((s, i) => (
              <div key={i} className="grid grid-cols-5 gap-2 items-center">
                <div>{s.no}</div>
                <Input value={s.nama} placeholder="Nama Murid" onChange={(e) => {
                  const u = [...students];
                  u[i].nama = e.target.value;
                  setDataKelas((p) => ({ ...p, [kelas]: u }));
                }} />
                <Button type="button" onClick={() => updateStatus(i, "sakit")} variant={s.sakit ? "default" : "outline"}>Sakit</Button>
                <Button type="button" onClick={() => updateStatus(i, "izin")} variant={s.izin ? "default" : "outline"}>Izin</Button>
                <Button type="button" onClick={() => updateStatus(i, "alpa")} variant={s.alpa ? "default" : "outline"}>Alpa</Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="no-print mt-4">
          <Button variant="secondary" onClick={exportExcel}>📤 Export Excel</Button>
        </div>

        <Card className="mt-6 print-card">
          <CardContent>
            <h2 className="font-bold mb-2">📈 Grafik Rekap</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={grafikData}>
                <XAxis dataKey="bulan" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="Hadir" fill="#16a34a" />
                <Bar dataKey="Sakit" fill="#2563eb" />
                <Bar dataKey="Izin" fill="#facc15" />
                <Bar dataKey="Alpa" fill="#dc2626" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
