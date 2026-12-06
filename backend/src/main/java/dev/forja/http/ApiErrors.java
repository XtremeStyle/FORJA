package dev.forja.http;
import dev.forja.auth.AuthException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
@RestControllerAdvice
public class ApiErrors {
    @ExceptionHandler(AuthException.class) public ResponseEntity<Map<String,String>> auth(AuthException e){return ResponseEntity.status(e.status()).cacheControl(CacheControl.noStore()).body(Map.of("code",e.code(),"message",e.getMessage()));}
    @ExceptionHandler(HttpMessageNotReadableException.class) public ResponseEntity<Map<String,String>> malformed(){return ResponseEntity.badRequest().body(Map.of("code","INVALID_JSON","message","Solicitud inválida."));}
}
