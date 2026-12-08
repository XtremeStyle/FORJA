package dev.forja.pilot;

import java.util.Set;

/** IDs shared by the garage and Arena favorites. */
public final class ChassisCatalog {
    private static final Set<String> IDS = Set.of(
        "atlas", "lynx", "volt", "specter", "kestrel", "gavilan", "harrier", "bulldozer", "brasa", "cefiro"
    );

    private ChassisCatalog() {}

    public static boolean contains(String chassis) {
        return chassis != null && IDS.contains(chassis);
    }
}
