package com.inmobiliaria.backend.controller;

import com.inmobiliaria.backend.model.RendicionPropietario;
import com.inmobiliaria.backend.service.RendicionPropietarioService;
import com.inmobiliaria.backend.service.InquilinoContratoService;
import com.inmobiliaria.backend.service.PropiedadService;
import com.inmobiliaria.backend.service.PersonaService;
import com.inmobiliaria.backend.repository.RendicionPropietarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/render-pdf")
public class RenderPdfController {

    @Autowired
    private RendicionPropietarioService rendicionService;

    @Autowired
    private RendicionPropietarioRepository rendicionRepo;

    @Autowired
    private InquilinoContratoService inquilinoContratoService;

    @Autowired
    private PropiedadService propiedadService;

    @Autowired
    private PersonaService personaService;

    @GetMapping("/rendicion/{id}")
    public ResponseEntity<byte[]> previewRendicion(@PathVariable Integer id) {
        return ResponseEntity.status(501).body(null);
    }

    @GetMapping("/recibo/{idPropiedad}/{idInquilino}")
    public ResponseEntity<byte[]> previewRecibo(
            @PathVariable Integer idPropiedad,
            @PathVariable Integer idInquilino) {
        return ResponseEntity.status(501).body(null);
    }
}
