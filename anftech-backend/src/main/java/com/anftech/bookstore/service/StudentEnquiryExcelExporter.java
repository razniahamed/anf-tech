package com.anftech.bookstore.service;

import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.HorizontalAlignment;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.VerticalAlignment;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.streaming.SXSSFSheet;
import org.apache.poi.xssf.streaming.SXSSFWorkbook;
import org.apache.poi.xssf.usermodel.XSSFCellStyle;
import org.apache.poi.xssf.usermodel.XSSFColor;
import org.apache.poi.xssf.usermodel.XSSFFont;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;

/**
 * Builds the "Download Excel" .xlsx for Student Enquiries. Uses POI's streaming workbook
 * (only 200 rows kept in memory) so thousands of records export without memory spikes.
 * Dates are written as real Excel date/time values in Sri Lanka time.
 */
@Component
public class StudentEnquiryExcelExporter {

    private static final ZoneId COLOMBO = ZoneId.of("Asia/Colombo");
    private static final String[] HEADERS = {"ID", "Student Name", "Location", "WhatsApp Number", "Submission Date", "Submission Time"};
    private static final int[] WIDTHS = {8, 32, 22, 20, 18, 16};
    private static final byte[] BRAND = {(byte) 0x0C, (byte) 0x2C, (byte) 0x9E};

    private final StudentEnquiryService service;

    public StudentEnquiryExcelExporter(StudentEnquiryService service) {
        this.service = service;
    }

    public byte[] export() {
        try (SXSSFWorkbook wb = new SXSSFWorkbook(200);
             ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            wb.setCompressTempFiles(true);
            SXSSFSheet sheet = wb.createSheet("Student Enquiries");

            CellStyle title = titleStyle(wb);
            CellStyle header = headerStyle(wb);
            CellStyle text = bodyStyle(wb, null, HorizontalAlignment.LEFT);
            CellStyle center = bodyStyle(wb, null, HorizontalAlignment.CENTER);
            CellStyle date = bodyStyle(wb, "dd mmm yyyy", HorizontalAlignment.CENTER);
            CellStyle time = bodyStyle(wb, "hh:mm AM/PM", HorizontalAlignment.CENTER);

            for (int i = 0; i < WIDTHS.length; i++) sheet.setColumnWidth(i, WIDTHS[i] * 256);

            // row 0: title, row 1: generated-at note, row 3: headers
            Row t = sheet.createRow(0);
            t.setHeightInPoints(24);
            cell(t, 0, "ANF TECH – Student Enquiries", title);
            sheet.addMergedRegion(new CellRangeAddress(0, 0, 0, HEADERS.length - 1));
            Row g = sheet.createRow(1);
            cell(g, 0, "Generated " + ZonedDateTime.now(COLOMBO).format(DateTimeFormatter.ofPattern("dd MMM yyyy, hh:mm a")) + " (Sri Lanka time)", null);

            int headerRow = 3;
            Row h = sheet.createRow(headerRow);
            h.setHeightInPoints(20);
            for (int i = 0; i < HEADERS.length; i++) cell(h, i, HEADERS[i], header);

            int[] r = {headerRow + 1};
            service.forEachForExport(e -> {
                Row row = sheet.createRow(r[0]++);
                Cell id = row.createCell(0);
                id.setCellValue(e.getId());
                id.setCellStyle(center);
                cell(row, 1, e.getStudentName(), text);
                cell(row, 2, e.getLocation(), text);
                cell(row, 3, formatPhone(e.getWhatsappNumber()), text);
                LocalDateTime at = LocalDateTime.ofInstant(e.getCreatedAt(), COLOMBO);
                Cell d = row.createCell(4);
                d.setCellValue(at.toLocalDate());
                d.setCellStyle(date);
                Cell tm = row.createCell(5);
                tm.setCellValue(at.toLocalTime().toSecondOfDay() / 86_400.0);
                tm.setCellStyle(time);
            });

            int last = Math.max(r[0] - 1, headerRow);
            sheet.setAutoFilter(new CellRangeAddress(headerRow, last, 0, HEADERS.length - 1));
            sheet.createFreezePane(0, headerRow + 1);

            wb.write(out);
            wb.dispose();
            return out.toByteArray();
        } catch (IOException ex) {
            throw new UncheckedIOException("Could not build the Excel file", ex);
        }
    }

    /** +94771234567 → +94 77 123 4567 */
    static String formatPhone(String p) {
        if (p == null || !p.matches("^\\+94\\d{9}$")) return p;
        return "+94 " + p.substring(3, 5) + " " + p.substring(5, 8) + " " + p.substring(8);
    }

    private static void cell(Row row, int col, String value, CellStyle style) {
        Cell c = row.createCell(col);
        c.setCellValue(value);
        if (style != null) c.setCellStyle(style);
    }

    private static CellStyle titleStyle(SXSSFWorkbook wb) {
        CellStyle s = wb.createCellStyle();
        Font f = wb.createFont();
        f.setBold(true);
        f.setFontHeightInPoints((short) 14);
        ((XSSFFont) f).setColor(new XSSFColor(BRAND, null));
        s.setFont(f);
        s.setVerticalAlignment(VerticalAlignment.CENTER);
        return s;
    }

    private static CellStyle headerStyle(SXSSFWorkbook wb) {
        XSSFCellStyle s = (XSSFCellStyle) wb.createCellStyle();
        Font f = wb.createFont();
        f.setBold(true);
        f.setColor(IndexedColors.WHITE.getIndex());
        s.setFont(f);
        s.setFillForegroundColor(new XSSFColor(BRAND, null));
        s.setFillPattern(FillPatternType.SOLID_FOREGROUND);
        s.setAlignment(HorizontalAlignment.CENTER);
        s.setVerticalAlignment(VerticalAlignment.CENTER);
        borders(s);
        return s;
    }

    private static CellStyle bodyStyle(SXSSFWorkbook wb, String format, HorizontalAlignment align) {
        CellStyle s = wb.createCellStyle();
        if (format != null) s.setDataFormat(wb.createDataFormat().getFormat(format));
        s.setAlignment(align);
        s.setVerticalAlignment(VerticalAlignment.CENTER);
        borders(s);
        return s;
    }

    private static void borders(CellStyle s) {
        s.setBorderBottom(BorderStyle.THIN);
        s.setBorderTop(BorderStyle.THIN);
        s.setBorderLeft(BorderStyle.THIN);
        s.setBorderRight(BorderStyle.THIN);
        s.setBottomBorderColor(IndexedColors.GREY_25_PERCENT.getIndex());
        s.setTopBorderColor(IndexedColors.GREY_25_PERCENT.getIndex());
        s.setLeftBorderColor(IndexedColors.GREY_25_PERCENT.getIndex());
        s.setRightBorderColor(IndexedColors.GREY_25_PERCENT.getIndex());
    }
}
