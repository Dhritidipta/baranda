package in.dhritidipta.baranda;

import android.content.Context;
import android.util.AtomicFile;
import java.io.File;
import java.io.FileNotFoundException;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * The app's three small files. The page owns the garden itself; this class only keeps its text.
 * The due list is the page's summary for the widget and reminders, and pending holds what was
 * ticked off there until the page next opens and adds it to the garden.
 */
final class GardenStore {
    // The page calls in from its own thread while receivers run on the main one.
    private static final Object LOCK = new Object();

    private final AtomicFile garden;
    private final AtomicFile dueList;
    private final AtomicFile pending;

    GardenStore(Context context) {
        File dir = context.getFilesDir();
        garden = new AtomicFile(new File(dir, "garden.json"));
        dueList = new AtomicFile(new File(dir, "due.json"));
        pending = new AtomicFile(new File(dir, "pending.json"));
    }

    String loadGarden() {
        synchronized (LOCK) {
            return read(garden, "");
        }
    }

    void saveGarden(String text) {
        synchronized (LOCK) {
            write(garden, text);
        }
    }

    DueList loadDueList() {
        synchronized (LOCK) {
            return DueList.parse(read(dueList, "{}"));
        }
    }

    void saveDueList(String text) {
        synchronized (LOCK) {
            write(dueList, text);
        }
    }

    /** Returns what was ticked off outside the page, and forgets it. */
    String takePending() {
        synchronized (LOCK) {
            String text = read(pending, "[]");
            pending.delete();
            return text;
        }
    }

    void markDone(String id, LocalDate day) {
        synchronized (LOCK) {
            try {
                JSONArray ticks = new JSONArray(read(pending, "[]"));
                ticks.put(new JSONObject().put("id", id).put("day", day.toString()));
                write(pending, ticks.toString());
                write(dueList, DueList.parse(read(dueList, "{}")).withDone(id, day).toJson());
            } catch (JSONException e) {
                throw new IllegalStateException(e);
            }
        }
    }

    private static String read(AtomicFile file, String fallback) {
        try {
            return new String(file.readFully(), StandardCharsets.UTF_8);
        } catch (FileNotFoundException e) {
            return fallback;
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    private static void write(AtomicFile file, String text) {
        FileOutputStream out = null;
        try {
            out = file.startWrite();
            out.write(text.getBytes(StandardCharsets.UTF_8));
            file.finishWrite(out);
        } catch (IOException e) {
            file.failWrite(out);
            throw new IllegalStateException(e);
        }
    }
}
