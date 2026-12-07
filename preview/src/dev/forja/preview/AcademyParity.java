package dev.forja.preview;

import dev.forja.academy.Challenge;
import dev.forja.auth.AuthException;
import java.util.Scanner;
import java.util.TreeSet;

/** Test-only text protocol; never exposed as an API or runtime endpoint. */
public final class AcademyParity {
    public static void main(String[] args) {
        for (String id : Challenge.ids()) {
            Challenge c = Challenge.of(id);
            System.out.printf("C\t%s\t%d\t%d,%d,%d\t%d,%d\t%s\t%s\t%d\t%d\t%b\t%b%n",
                    c.id(), c.size(), c.startX(), c.startY(), c.heading(), c.goalX(), c.goalY(),
                    String.join(";", new TreeSet<>(c.blocked())), String.join(";", c.checkpoints()), c.limit(), c.xp(), c.advanced(), c.requiresLoop());
        }
        try (Scanner input = new Scanner(System.in)) {
            while (input.hasNextLine()) {
                String[] row = input.nextLine().split("\t", -1);
                if (row.length != 2) throw new IllegalArgumentException("Invalid test fixture");
                try {
                    System.out.println(Challenge.of(row[0]).completes(row[1]) ? "GOAL" : "FAILED");
                } catch (AuthException e) {
                    if (e.status() != 400) throw e;
                    System.out.println("INVALID");
                }
            }
        }
    }
}
