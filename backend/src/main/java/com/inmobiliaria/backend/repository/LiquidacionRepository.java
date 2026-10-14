package com.inmobiliaria.backend.repository;

import com.inmobiliaria.backend.model.LiquidacionMensual;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface LiquidacionRepository extends JpaRepository<LiquidacionMensual, Integer> {
    List<LiquidacionMensual> findByContratoIdOperacion(Integer idContrato);

    /** Cobros de un propietario, en un mes y moneda, que siguen sin rendir y no están anulados. */
    @Query("select l from LiquidacionMensual l join fetch l.contrato c "
         + "where c.vendedorPropietario.idPersona = :idPropietario and l.mesAnoLiquidado = :mesAno "
         + "and l.idRendicion is null and l.fechaPagoReal is not null "
         + "and (l.anulada is null or l.anulada = false) and coalesce(l.moneda, 'ARS') = :moneda")
    List<LiquidacionMensual> findRendibles(@Param("idPropietario") Integer idPropietario,
                                           @Param("mesAno") String mesAno,
                                           @Param("moneda") String moneda);

    /** Cobros incluidos en una rendición. */
    List<LiquidacionMensual> findByIdRendicion(Integer idRendicion);

    /** Mayor número de recibo emitido (formato 0001-00000023), o null si todavía no hay ninguno. */
    @Query("select max(l.numeroRecibo) from LiquidacionMensual l where l.numeroRecibo like '____-________'")
    String maxNumeroRecibo();
}