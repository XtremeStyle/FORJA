package dev.forja.config;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.fail;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class JsonBodyLimitFilterTest {
    @Test
    void preservesBoundedJsonAcrossSupportedMediaTypes() throws Exception {
        byte[] payload = "[]".getBytes(java.nio.charset.StandardCharsets.UTF_8);
        for (String mediaType : new String[] {"application/json", "application/vnd.forja+json; charset=UTF-8"}) {
            var request = new MockHttpServletRequest("POST", "/api/academy/complete");
            request.setContentType(mediaType);
            request.setContent(payload);
            new JsonBodyLimitFilter().doFilter(request, new MockHttpServletResponse(), (req, res) ->
                assertArrayEquals(payload, req.getInputStream().readAllBytes()));
        }
    }

    @Test
    void enforcesTheByteLimitForBodiesWithAndWithoutADeclaredLength() throws Exception {
        for (boolean lengthDeclared : new boolean[] {true, false}) {
            var request = new MockHttpServletRequest("POST", "/api/auth/login") {
                @Override
                public long getContentLengthLong() {
                    return lengthDeclared ? super.getContentLengthLong() : -1;
                }
            };
            request.setContentType("application/vnd.forja+json");
            request.setContent(new byte[JsonBodyLimitFilter.MAX_BYTES + 1]);
            var response = new MockHttpServletResponse();
            new JsonBodyLimitFilter().doFilter(request, response, (req, res) -> fail("Oversized JSON reached the handler"));
            assertEquals(413, response.getStatus());
            assertEquals("no-store", response.getHeader("Cache-Control"));
        }
    }
}
