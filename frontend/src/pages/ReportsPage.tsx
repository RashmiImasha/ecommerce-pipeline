import React, { useRef, useState, useEffect } from 'react';
import { FileText, Calendar } from 'lucide-react';
import { getDailySummary, getAvailableDates } from '../api';
import DateFilter from '../components/DateFilter';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const ReportsPage: React.FC = () => {
  const [selectedDate, setSelectedDate] = useState('');
  const [availableDates, setAvailableDates] = useState<string[]>([]);
  const [summary, setSummary] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    getAvailableDates().then((res) => {
      setAvailableDates(res.data.dates.map((d: any) => d.date));
    }).catch(() => {});
  }, []);

  const fetchData = async (date: string) => {
    try {
      setLoading(true);
      const res = await getDailySummary(date || undefined);
      setSummary(res.data.summary || []);
    } catch (err) {
      console.error('Failed to fetch report data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(selectedDate);
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      fetchData(selectedDate);
    }, 60000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [selectedDate]);

  // Group by report_date
  const byDate = summary.reduce((acc: any, row: any) => {
    const date = row.report_date;
    if (!acc[date]) acc[date] = [];
    acc[date].push(row);
    return acc;
  }, {});

  const dates = Object.keys(byDate).sort().reverse();

  const downloadPDF = (date: string, data: any[]) => {
    const doc = new jsPDF();

    // ── Header ──
    doc.setFillColor(59, 130, 246);
    doc.rect(0, 0, 210, 30, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('E-Commerce Daily Analytics Report', 14, 13);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Report Date: ${date}`, 14, 22);
    doc.text(
      `Generated: ${new Date().toLocaleString()}`,
      210 - 14,
      22,
      { align: 'right' }
    );

    // ── Summary Stats ──
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('Product Performance Summary', 14, 42);

    const totalViews = data.reduce(
      (sum, r) => sum + (r.total_views || 0), 0
    );
    const totalPurchases = data.reduce(
      (sum, r) => sum + (r.total_purchases || 0), 0
    );
    const totalCartAdds = data.reduce(
      (sum, r) => sum + (r.total_cart_adds || 0), 0
    );
    const avgConversion = data.length > 0
      ? (data.reduce(
          (sum, r) => sum + (Number(r.conversion_rate) || 0), 0
        ) / data.length).toFixed(2)
      : '0.00';

    // Summary boxes
    const boxY = 48;
    const boxes = [
      { label: 'Total Products', value: String(data.length), color: [239, 246, 255] },
      { label: 'Total Views',    value: totalViews.toLocaleString(), color: [240, 253, 244] },
      { label: 'Total Purchases',value: totalPurchases.toLocaleString(), color: [254, 252, 232] },
      { label: 'Avg Conversion', value: `${avgConversion}%`, color: [245, 243, 255] },
    ];

    boxes.forEach((box, i) => {
      const x = 14 + i * 46;
      doc.setFillColor(...(box.color as [number, number, number]));
      doc.roundedRect(x, boxY, 42, 18, 3, 3, 'F');
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text(box.label, x + 4, boxY + 6);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 30, 30);
      doc.text(box.value, x + 4, boxY + 14);
    });

    // ── Products Table ──
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('Product Breakdown', 14, 80);

    autoTable(doc, {
      startY: 84,
      head: [[
        'Product', 'Category', 'Views',
        'Cart Adds', 'Purchases', 'Conversion'
      ]],
      body: data.map((row) => [
        row.product_name || row.product_id,
        row.category || '-',
        row.total_views,
        row.total_cart_adds,
        row.total_purchases,
        `${row.conversion_rate}%`,
      ]),
      headStyles: {
        fillColor: [59, 130, 246],
        textColor: 255,
        fontStyle: 'bold',
        fontSize: 9,
      },
      bodyStyles: {
        fontSize: 9,
        textColor: [50, 50, 50],
      },
      alternateRowStyles: {
        fillColor: [248, 250, 252],
      },
      columnStyles: {
        0: { cellWidth: 50 },
        1: { cellWidth: 30 },
        2: { halign: 'right' },
        3: { halign: 'right' },
        4: { halign: 'right' },
        5: { halign: 'right' },
      },
      didDrawCell: (hookData) => {
        // Color conversion rate cell
        if (
          hookData.section === 'body' &&
          hookData.column.index === 5
        ) {
          const val = parseFloat(
            String(hookData.cell.raw).replace('%', '')
          );
          if (val < 5) {
            doc.setTextColor(220, 38, 38);
          } else if (val < 10) {
            doc.setTextColor(161, 98, 7);
          } else {
            doc.setTextColor(22, 163, 74);
          }
          doc.setFontSize(9);
          doc.text(
            String(hookData.cell.raw),
            hookData.cell.x + hookData.cell.width - 2,
            hookData.cell.y + hookData.cell.height / 2 + 1,
            { align: 'right' }
          );
          doc.setTextColor(50, 50, 50);
        }
      },
    });

    // ── Footer ──
    const pageHeight = doc.internal.pageSize.height;
    doc.setDrawColor(200, 200, 200);
    doc.line(14, pageHeight - 15, 196, pageHeight - 15);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(150, 150, 150);
    doc.text(
      'E-Commerce Analytics Pipeline — Auto Generated Report',
      14,
      pageHeight - 8
    );
    doc.text(
      `Page 1`,
      196,
      pageHeight - 8,
      { align: 'right' }
    );

    // ── Save ──
    doc.save(`ecommerce_report_${date}.pdf`);
  };

  return (
    <div className="space-y-6">

      {/* Header + Date Filter */}
      <div className="flex flex-col md:flex-row
                      md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900
                         flex items-center gap-2">
            <FileText size={22} className="text-purple-500" />
            Daily Reports
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Daily product summaries generated by Airflow DAG
          </p>
        </div>
        <DateFilter
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          availableDates={availableDates}
        />

        
      </div>

      {loading ? (
        <p className="text-gray-400 text-sm">Loading reports...</p>
      ) : dates.length === 0 ? (
        <div className="bg-purple-50 border border-purple-200
                        rounded-xl p-6 text-center">
          <FileText size={32}
            className="text-purple-400 mx-auto mb-2" />
          <p className="text-purple-700 font-medium">
            No reports
            {selectedDate ? ` for ${selectedDate}` : ' generated yet'}
          </p>
          <p className="text-purple-600 text-sm mt-1">
            Trigger the Airflow DAG at
            <span className="font-mono ml-1 text-blue-600">
              http://localhost:8081
            </span>
          </p>
        </div>
      ) : (
        dates.map((date) => (
          <div key={date}
            className="bg-white rounded-xl border
                       border-gray-200 p-5">

            {/* Date Header */}
            <div className="flex items-center gap-2 mb-4">
              <Calendar size={16} className="text-purple-500" />
              <h2 className="text-base font-semibold text-gray-800">
                Report — {date}
              </h2>
              <span className="ml-auto text-xs text-gray-400">
                {byDate[date].length} products
              </span>
              <button
                onClick={() => downloadPDF(date, byDate[date])}
                className="ml-auto flex items-center gap-2 
                            bg-blue-500 hover:bg-blue-600
                            text-white text-xs font-medium
                            px-3 py-1.5 rounded-lg
                            transition-colors"
              >
                <FileText size={13} />
                Download PDF
              </button>
            </div>

            {/* Products Table */}
            <table className="w-full text-sm">
              <thead>
                <tr className="text-gray-500 text-xs
                               border-b bg-gray-50">
                  <th className="text-left py-2 px-3">Product</th>
                  <th className="text-left py-2 px-3">Category</th>
                  <th className="text-right py-2 px-3">Views</th>
                  <th className="text-right py-2 px-3">Cart Adds</th>
                  <th className="text-right py-2 px-3">Purchases</th>
                  <th className="text-right py-2 px-3">Conversion</th>
                </tr>
              </thead>
              <tbody>
                {byDate[date].map((row: any, i: number) => (
                  <tr key={i}
                    className="border-b border-gray-50
                               hover:bg-gray-50">
                    <td className="py-2 px-3 font-medium text-gray-800">
                      {row.product_name || row.product_id}
                    </td>
                    <td className="py-2 px-3 text-gray-500">
                      {row.category}
                    </td>
                    <td className="py-2 px-3 text-right text-blue-600">
                      {row.total_views}
                    </td>
                    <td className="py-2 px-3 text-right text-yellow-600">
                      {row.total_cart_adds}
                    </td>
                    <td className="py-2 px-3 text-right text-green-600">
                      {row.total_purchases}
                    </td>
                    <td className="py-2 px-3 text-right">
                      <span className={`px-2 py-0.5 rounded-full
                                        text-xs font-medium
                        ${Number(row.conversion_rate) < 5
                          ? 'bg-red-100 text-red-600'
                          : Number(row.conversion_rate) < 10
                          ? 'bg-yellow-100 text-yellow-600'
                          : 'bg-green-100 text-green-600'
                        }`}>
                        {row.conversion_rate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}
    </div>
  );
};

export default ReportsPage;