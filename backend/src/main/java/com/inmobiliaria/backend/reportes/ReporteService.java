package com.inmobiliaria.backend.reportes;

import net.sf.jasperreports.engine.JRException;
import net.sf.jasperreports.engine.JRParameter;
import net.sf.jasperreports.engine.JasperCompileManager;
import net.sf.jasperreports.engine.JasperExportManager;
import net.sf.jasperreports.engine.JasperFillManager;
import net.sf.jasperreports.engine.JasperPrint;
import net.sf.jasperreports.engine.JasperReport;
import net.sf.jasperreports.engine.data.JRBeanCollectionDataSource;
import org.apache.poi.ss.usermodel.BorderStyle;
import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.DataFormat;
import org.apache.poi.ss.usermodel.FillPatternType;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.IndexedColors;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.util.CellRangeAddress;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class ReporteService {

    private static final Locale ES_AR = Locale.of("es", "AR");
    private static final DateTimeFormatter AHORA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm", ES_AR);
    private static final String PLANTILLA = "reportes/movimientos.jrxml";
    private static final String[] COLUMNAS = {"Fecha", "Tipo", "Concepto", "Propiedad", "Persona", "Moneda", "Estado", "Monto"};
    private static final int[] ANCHOS = {12, 14, 40, 32, 28, 9, 16, 16};

    private volatile JasperReport plantillaCompilada;

    public byte[] movimientosPdf(List<MovimientoReporte> filas, String periodo, String usuario) {
        try {
            Map<String, Object> parametros = new HashMap<>();
            parametros.put("TITULO", "Movimientos financieros");
            parametros.put("PERIODO", periodo);
            parametros.put("GENERADO_POR", usuario);
            parametros.put("GENERADO_EL", LocalDateTime.now().format(AHORA));
            parametros.put(JRParameter.REPORT_LOCALE, ES_AR);
            JasperPrint impreso = JasperFillManager.fillReport(plantilla(), parametros, new JRBeanCollectionDataSource(filas));
            return JasperExportManager.exportReportToPdf(impreso);
        } catch (JRException e) {
            throw new ReporteException("No se pudo generar el PDF de movimientos", e);
        }
    }

    public byte[] movimientosExcel(List<MovimientoReporte> filas, String periodo) {
        try (XSSFWorkbook libro = new XSSFWorkbook(); ByteArrayOutputStream salida = new ByteArrayOutputStream()) {
            Sheet hoja = libro.createSheet("Movimientos");
            DataFormat formatos = libro.createDataFormat();

            Font fuenteTitulo = libro.createFont();
            fuenteTitulo.setBold(true);
            fuenteTitulo.setFontHeightInPoints((short) 14);
            CellStyle estiloTitulo = libro.createCellStyle();
            estiloTitulo.setFont(fuenteTitulo);

            Font fuenteEncabezado = libro.createFont();
            fuenteEncabezado.setBold(true);
            fuenteEncabezado.setColor(IndexedColors.WHITE.getIndex());
            CellStyle estiloEncabezado = libro.createCellStyle();
            estiloEncabezado.setFont(fuenteEncabezado);
            estiloEncabezado.setFillForegroundColor(IndexedColors.GREY_80_PERCENT.getIndex());
            estiloEncabezado.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            estiloEncabezado.setBorderBottom(BorderStyle.THIN);

            CellStyle estiloFecha = libro.createCellStyle();
            estiloFecha.setDataFormat(formatos.getFormat("dd/mm/yyyy"));

            CellStyle estiloMonto = libro.createCellStyle();
            estiloMonto.setDataFormat(formatos.getFormat("#,##0.00"));

            Font fuenteTotal = libro.createFont();
            fuenteTotal.setBold(true);
            CellStyle estiloTotalTexto = libro.createCellStyle();
            estiloTotalTexto.setFont(fuenteTotal);
            estiloTotalTexto.setBorderTop(BorderStyle.THIN);
            CellStyle estiloTotalMonto = libro.createCellStyle();
            estiloTotalMonto.cloneStyleFrom(estiloMonto);
            estiloTotalMonto.setFont(fuenteTotal);
            estiloTotalMonto.setBorderTop(BorderStyle.THIN);

            Row titulo = hoja.createRow(0);
            Cell celdaTitulo = titulo.createCell(0);
            celdaTitulo.setCellValue("Movimientos financieros - " + periodo);
            celdaTitulo.setCellStyle(estiloTitulo);

            Row encabezado = hoja.createRow(1);
            for (int i = 0; i < COLUMNAS.length; i++) {
                Cell c = encabezado.createCell(i);
                c.setCellValue(COLUMNAS[i]);
                c.setCellStyle(estiloEncabezado);
                hoja.setColumnWidth(i, ANCHOS[i] * 256);
            }

            int fila = 2;
            for (MovimientoReporte m : filas) {
                Row r = hoja.createRow(fila++);
                Cell fecha = r.createCell(0);
                if (m.getFecha() != null) {
                    fecha.setCellValue(m.getFecha());
                    fecha.setCellStyle(estiloFecha);
                }
                r.createCell(1).setCellValue(m.getTipo());
                r.createCell(2).setCellValue(m.getConcepto());
                r.createCell(3).setCellValue(m.getPropiedad());
                r.createCell(4).setCellValue(m.getPersona());
                r.createCell(5).setCellValue(m.getMoneda());
                r.createCell(6).setCellValue(m.getEstado());
                Cell monto = r.createCell(7);
                monto.setCellValue(m.getMontoConSigno().doubleValue());
                monto.setCellStyle(estiloMonto);
            }

            int primeraFila = 3;
            int ultimaFila = Math.max(fila, primeraFila);
            Set<String> monedas = new LinkedHashSet<>();
            filas.forEach(m -> monedas.add(m.getMoneda()));
            fila++;
            for (String moneda : monedas) {
                Row total = hoja.createRow(fila++);
                Cell etiqueta = total.createCell(6);
                etiqueta.setCellValue("Saldo " + moneda);
                etiqueta.setCellStyle(estiloTotalTexto);
                Cell formula = total.createCell(7);
                formula.setCellFormula("SUMIF(F" + primeraFila + ":F" + ultimaFila + ",\"" + moneda + "\",H"
                        + primeraFila + ":H" + ultimaFila + ")");
                formula.setCellStyle(estiloTotalMonto);
            }

            hoja.createFreezePane(0, 2);
            if (!filas.isEmpty()) {
                hoja.setAutoFilter(new CellRangeAddress(1, filas.size() + 1, 0, COLUMNAS.length - 1));
            }
            libro.write(salida);
            return salida.toByteArray();
        } catch (IOException e) {
            throw new ReporteException("No se pudo generar el Excel de movimientos", e);
        }
    }

    private JasperReport plantilla() throws JRException {
        JasperReport compilada = plantillaCompilada;
        if (compilada == null) {
            synchronized (this) {
                compilada = plantillaCompilada;
                if (compilada == null) {
                    try (InputStream jrxml = new ClassPathResource(PLANTILLA).getInputStream()) {
                        compilada = JasperCompileManager.compileReport(jrxml);
                        plantillaCompilada = compilada;
                    } catch (IOException e) {
                        throw new ReporteException("No se encontró la plantilla " + PLANTILLA, e);
                    }
                }
            }
        }
        return compilada;
    }
}
