package poultry_sales.api;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import poultry_sales.api.model.Charge;
import poultry_sales.api.model.Client;
import poultry_sales.api.model.Payment;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ClientTest {

    private Client client;

    @BeforeEach
    void setUp() {
        client = new Client();
        client.setName("Seu João");

        // o João pegou um frango de 32 e uma linguiça de 28
        client.addCharge(newCharge("frango", "32.00"));
        client.addCharge(newCharge("linguiça", "28.00"));
    }

    @Test
    void shouldSumCharges() {
        assertEquals(new BigDecimal("60.00"), client.getBalance());
    }

    @Test
    void shouldSubtractPartialPayment() {
        client.addPayment(newPayment("20.00"));

        assertEquals(new BigDecimal("40.00"), client.getBalance());
    }

    @Test
    void shouldZeroBalanceAfterFullPayment() {
        client.addPayment(newPayment("60.00"));

        assertEquals(new BigDecimal("0.00"), client.getBalance());
    }

    // métodos auxiliares: evitam repetir a montagem em cada teste
    private Charge newCharge(String description, String amount) {
        Charge charge = new Charge();
        charge.setDescription(description);
        charge.setAmount(new BigDecimal(amount));
        return charge;
    }

    private Payment newPayment(String amount) {
        Payment payment = new Payment();
        payment.setAmount(new BigDecimal(amount));
        return payment;
    }
}