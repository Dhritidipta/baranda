package in.dhritidipta.baranda;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;

/** Intents used by both the widget and the reminder. */
final class Intents {
    static final String EXTRA_ID = "id";
    private static final int FLAGS =
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE;

    private Intents() {}

    static PendingIntent openApp(Context context) {
        return PendingIntent.getActivity(context, 0, new Intent(context, MainActivity.class), FLAGS);
    }

    static PendingIntent openPlant(Context context, String id) {
        Intent intent = new Intent(context, MainActivity.class)
                .setData(uri("plant", id)).putExtra(EXTRA_ID, id);
        return PendingIntent.getActivity(context, 0, intent, FLAGS);
    }

    static PendingIntent markDone(Context context, String id) {
        Intent intent = new Intent(context, DoneReceiver.class)
                .setData(uri("done", id)).putExtra(EXTRA_ID, id);
        return PendingIntent.getBroadcast(context, 0, intent, FLAGS);
    }

    // Extras don't tell two PendingIntents apart, but their data does.
    private static Uri uri(String what, String id) {
        return new Uri.Builder().scheme("baranda").authority(what).appendPath(id).build();
    }
}
