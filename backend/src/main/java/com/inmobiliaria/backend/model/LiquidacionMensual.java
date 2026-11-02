package com.inmobiliaria.backend.model;

import jakarta.persistence.*;
import lombok.Data;
import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@Entity
@Table(name = "Liquidaciones_Mensuales")
public class LiquidacionMensual {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_liquidacion")
    private Integer idLiquidacion;

    @ManyToOne
    @JoinColumn(name = "id_contrato", nullable = false)
    private ContratoOperacion contrato;

    @Column(name = "mes_ano_liquidado", nullable = false, length = 20)
    private String mesAnoLiquidado;

    @Column(name = "fecha_vencimiento", nullable = false)
    private LocalDate fechaVencimiento;

    @Column(name = "fecha_pago_real", nullable = true)
    private LocalDate fechaPagoReal;

    @Column(name = "monto_alquiler_base", nullable = false, precision = 12, scale = 2)
    private BigDecimal montoAlquilerBase;

    @Column(name = "monto_mora_calculado", nullable = false, precision = 12, scale = 2)
    private BigDecimal montoMoraCalculado = BigDecimal.ZERO;

    @Column(name = "dias_atraso")
    private Integer diasAtraso = 0;

    @Column(name = "total_abonado_inquilino", precision = 12, scale = 2)
    private BigDecimal totalAbonadoInquilino;

    @Column(name = "porcentaje_honorarios_administracion", precision = 4, scale = 2)
    private BigDecimal porcentajeHonorariosAdministracion = new BigDecimal("10.00");

    @Column(name = "monto_comision_inmobiliaria", precision = 12, scale = 2)
    private BigDecimal montoComisionInmobiliaria;

    @Column(name = "es_co_corretaje_mensual")
    private Boolean esCoCorretajeMensual = false;

    @Column(name = "monto_neto_a_rendir", precision = 12, scale = 2)
    private BigDecimal montoNetoARendir;

    @Enumerated(EnumType.STRING)
    @Column(name = "estado_rendicion")
    private EstadoRendicion estadoRendicion = EstadoRendicion.Pendiente;

    @Column(name = "moneda", length = 3)
    private String moneda = "ARS";

    @Column(name = "numero_recibo", length = 20, unique = true)
    private String numeroRecibo;

    @Column(name = "medio_pago", length = 50)
    private String medioPago;

    @Column(name = "mora_para_inmobiliaria")
    private Boolean moraParaInmobiliaria = false;

    @Column(name = "anulada")
    private Boolean anulada = false;

    @Column(name = "motivo_anulacion", length = 300)
    private String motivoAnulacion;

    @Column(name = "id_movimiento")
    private Integer idMovimiento;

    @Column(name = "id_rendicion")
    private Integer idRendicion;

    @Column(name = "observaciones", length = 500)
    private String observaciones;

    @Column(name = "monto_servicios", precision = 12, scale = 2)
    private BigDecimal montoServicios = BigDecimal.ZERO;

    @Column(name = "servicios_detalle", length = 1000)
    private String serviciosDetalle;

    @Column(name = "concepto", length = 80)
    private String concepto = "Alquiler";

    @Column(name = "monto_alquiler_mes", precision = 12, scale = 2)
    private BigDecimal montoAlquilerMes;

    @Column(name = "pago_parcial")
    private Boolean pagoParcial = false;

    @Column(name = "saldo_alquiler_pendiente", precision = 12, scale = 2)
    private BigDecimal saldoAlquilerPendiente;

    @Column(name = "registrado_por", length = 80)
    private String registradoPor;

    @Column(name = "anulado_por", length = 80)
    private String anuladoPor;

    @Transient
    private java.util.List<Integer> cargosIds;

    public enum EstadoRendicion {
        Pendiente, CobradoInquilino, RendidoAlPropietario
    }
}