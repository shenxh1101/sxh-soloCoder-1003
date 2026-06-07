import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import type { Task, ExportConfig } from '@/types';
import { DIMENSION_NAMES, PLATFORM_NAMES } from '@/data/defaultRules';
import { formatDate, getSeverityLabel } from '@/lib/utils';

export async function exportToPDF(
  task: Task,
  config: ExportConfig
): Promise<void> {
  const { products, results, rules } = task;
  const { includeResolved, includeSuggestions } = config;

  let filteredResults = results;
  if (!includeResolved) {
    filteredResults = results.filter(r => r.status !== 'resolved');
  }

  const criticalCount = filteredResults.filter(r => r.severity === 'critical').length;
  const warningCount = filteredResults.filter(r => r.severity === 'warning').length;
  const infoCount = filteredResults.filter(r => r.severity === 'info').length;
  const passCount = filteredResults.filter(r => r.severity === 'pass').length;
  const resolvedCount = filteredResults.filter(r => r.severity !== 'pass' && r.status === 'resolved').length;
  const pendingCount = filteredResults.filter(r => r.severity !== 'pass' && (r.status === 'pending' || r.status === 'confirmed')).length;

  const pdf = new jsPDF('p', 'mm', 'a4');
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 20;
  let yPosition = margin;

  pdf.setFillColor(30, 58, 95);
  pdf.rect(0, 0, pageWidth, 35, 'F');

  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(20);
  pdf.setFont('helvetica', 'bold');
  pdf.text('商品上架检查报告', margin, 22);

  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  pdf.text(`生成时间: ${formatDate(new Date())}`, margin, 32);

  yPosition = 50;

  pdf.setTextColor(0, 0, 0);
  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text('任务概览', margin, yPosition);
  yPosition += 8;

  pdf.setFontSize(10);
  pdf.setFont('helvetica', 'normal');
  const overviewItems = [
    ['任务名称', task.name],
    ['平台', PLATFORM_NAMES[task.platform]],
    ['类目', task.category],
    ['商品数量', `${products.length} 件`],
    ['检查规则', `${rules.filter(r => r.enabled).length} 项`],
    ['创建时间', formatDate(task.createdAt)],
  ];

  overviewItems.forEach(([label, value]) => {
    pdf.setTextColor(100, 100, 100);
    pdf.text(label, margin, yPosition);
    pdf.setTextColor(0, 0, 0);
    pdf.text(String(value), margin + 40, yPosition);
    yPosition += 6;
  });

  yPosition += 5;
  pdf.setDrawColor(220, 220, 220);
  pdf.line(margin, yPosition, pageWidth - margin, yPosition);
  yPosition += 10;

  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.text('检查结果统计', margin, yPosition);
  yPosition += 8;

  const stats = [
    { label: '严重问题', count: criticalCount, color: [230, 57, 70] },
    { label: '警告问题', count: warningCount, color: [255, 183, 3] },
    { label: '提示问题', count: infoCount, color: [33, 158, 188] },
    { label: '检查通过', count: passCount, color: [42, 157, 143] },
  ];

  stats.forEach((stat, index) => {
    const x = margin + index * 45;
    
    pdf.setFillColor(stat.color[0], stat.color[1], stat.color[2]);
    pdf.roundedRect(x, yPosition, 40, 25, 3, 3, 'F');
    
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text(String(stat.count), x + 20, yPosition + 16, { align: 'center' });
    
    pdf.setTextColor(100, 100, 100);
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.text(stat.label, x + 20, yPosition + 35, { align: 'center' });
  });

  yPosition += 50;

  const progressStats = [
    { label: '已处理', count: resolvedCount, color: [42, 157, 143] },
    { label: '待处理', count: pendingCount, color: [255, 183, 3] },
  ];

  progressStats.forEach((stat, index) => {
    const x = margin + index * 45;
    
    pdf.setFillColor(stat.color[0], stat.color[1], stat.color[2]);
    pdf.roundedRect(x, yPosition, 40, 25, 3, 3, 'F');
    
    pdf.setTextColor(255, 255, 255);
    pdf.setFontSize(16);
    pdf.setFont('helvetica', 'bold');
    pdf.text(String(stat.count), x + 20, yPosition + 16, { align: 'center' });
    
    pdf.setTextColor(100, 100, 100);
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.text(stat.label, x + 20, yPosition + 35, { align: 'center' });
  });

  yPosition += 50;

  if (yPosition > pageHeight - 50) {
    pdf.addPage();
    yPosition = margin;
  }

  pdf.setFontSize(14);
  pdf.setFont('helvetica', 'bold');
  pdf.setTextColor(0, 0, 0);
  pdf.text('问题详情', margin, yPosition);
  yPosition += 10;

  const issues = filteredResults.filter(r => r.severity !== 'pass');
  
  for (let i = 0; i < Math.min(issues.length, 15); i++) {
    const result = issues[i];
    const product = products.find(p => p.id === result.productId);

    if (yPosition > pageHeight - 40) {
      pdf.addPage();
      yPosition = margin;
    }

    const severityColor: Record<string, number[]> = {
      critical: [230, 57, 70],
      warning: [255, 183, 3],
      info: [33, 158, 188],
    };

    const color = severityColor[result.severity] || [100, 100, 100];
    
    pdf.setFillColor(color[0], color[1], color[2]);
    pdf.roundedRect(margin, yPosition - 4, 4, 20, 2, 2, 'F');

    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'bold');
    pdf.setTextColor(0, 0, 0);
    pdf.text(DIMENSION_NAMES[result.dimension], margin + 8, yPosition + 2);
    
    pdf.setFontSize(9);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(color[0], color[1], color[2]);
    pdf.text(getSeverityLabel(result.severity), pageWidth - margin - 20, yPosition + 2);

    yPosition += 6;

    pdf.setFontSize(9);
    pdf.setTextColor(80, 80, 80);
    const productTitle = product?.title || '未知商品';
    const splitTitle = pdf.splitTextToSize(productTitle, pageWidth - margin - 15);
    pdf.text(splitTitle, margin + 8, yPosition);
    yPosition += splitTitle.length * 5;

    pdf.setTextColor(60, 60, 60);
    const splitMessage = pdf.splitTextToSize(result.message, pageWidth - margin - 15);
    pdf.text(splitMessage, margin + 8, yPosition);
    yPosition += splitMessage.length * 5;

    if (includeSuggestions) {
      pdf.setTextColor(42, 157, 143);
      pdf.setFontSize(8);
      pdf.text('建议:', margin + 8, yPosition);
      const splitSuggestion = pdf.splitTextToSize(result.suggestion, pageWidth - margin - 25);
      pdf.text(splitSuggestion, margin + 15, yPosition);
      yPosition += splitSuggestion.length * 4.5;
    }

    yPosition += 4;
    pdf.setDrawColor(230, 230, 230);
    pdf.line(margin + 8, yPosition, pageWidth - margin, yPosition);
    yPosition += 6;
  }

  if (issues.length > 15) {
    pdf.setFontSize(9);
    pdf.setTextColor(100, 100, 100);
    pdf.text(`... 还有 ${issues.length - 15} 条问题，请查看Excel版本获取完整内容`, margin, yPosition);
  }

  pdf.setFillColor(240, 240, 240);
  pdf.rect(0, pageHeight - 15, pageWidth, 15, 'F');
  pdf.setFontSize(8);
  pdf.setTextColor(100, 100, 100);
  pdf.text('电商商品检查工具 - 自动化检查报告', pageWidth / 2, pageHeight - 5, { align: 'center' });

  pdf.save(`${task.name}_检查报告_${new Date().toISOString().split('T')[0]}.pdf`);
}

export async function exportElementToPDF(
  elementId: string,
  filename: string
): Promise<void> {
  const element = document.getElementById(elementId);
  if (!element) {
    throw new Error('Element not found');
  }

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    logging: false,
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF('p', 'mm', 'a4');
  const imgWidth = 210;
  const imgHeight = (canvas.height * imgWidth) / canvas.width;

  pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
  pdf.save(`${filename}.pdf`);
}
