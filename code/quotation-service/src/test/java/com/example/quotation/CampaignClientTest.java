package com.example.quotation;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.example.quotation.client.CampagneCampaign;
import com.example.quotation.client.CampaignClient;
import com.example.quotation.exception.ApiException;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

/** Le client REST de Campaign est testé contre un mini serveur HTTP local : aucun service Campagnes n'est lancé. */
class CampaignClientTest {

    static final UUID CONNU = UUID.fromString("9a2f7c31-0000-4000-8000-000000000001");

    HttpServer serveur;
    CampaignClient client;

    @BeforeEach
    void demarrer() throws Exception {
        serveur = HttpServer.create(new InetSocketAddress("localhost", 0), 0);
        serveur.createContext("/campagnes/", ex -> {
            boolean connu = ex.getRequestURI().getPath().endsWith(CONNU.toString());
            byte[] corps = (connu
                    ? "{\"id\":\"" + CONNU + "\",\"nom\":\"Printemps\",\"objectif\":\"VENTES\",\"statut\":\"ACTIVE\",\"champInconnu\":1}"
                    : "{\"code\":404,\"message\":\"Campagne introuvable\"}").getBytes(StandardCharsets.UTF_8);
            ex.getResponseHeaders().add("Content-Type", "application/json");
            ex.sendResponseHeaders(connu ? 200 : 404, corps.length);
            ex.getResponseBody().write(corps);
            ex.close();
        });
        serveur.start();
        client = new CampaignClient("http://localhost:" + serveur.getAddress().getPort());
    }

    @AfterEach
    void arreter() {
        serveur.stop(0);
    }

    @Test
    void campagneConnueEstLueEtLesChampsInconnusIgnores() {
        CampagneCampaign c = client.trouver(CONNU);
        assertEquals("Printemps", c.nom());
        assertEquals("ACTIVE", c.statut());
    }

    @Test
    void campagneInconnueDonne404() {
        ApiException e = assertThrows(ApiException.class, () -> client.trouver(UUID.randomUUID()));
        assertEquals(HttpStatus.NOT_FOUND, e.getStatus());
    }

    @Test
    void serviceArreteDonne503() {
        serveur.stop(0);
        ApiException e = assertThrows(ApiException.class, () -> client.trouver(CONNU));
        assertEquals(HttpStatus.SERVICE_UNAVAILABLE, e.getStatus());
    }
}
