package dev.forja.career;
import java.util.List;
public interface CareerStore { List<String> claims(String pilot); boolean claim(String pilot,String mission); }
