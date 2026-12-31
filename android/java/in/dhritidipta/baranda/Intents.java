package in.dhritidipta.baranda;

import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;

/** Intents used by both the widget and the reminder. */
final class Intents {
    static final String EXTRA_ID = "id";
    private static final String CUTTING = "cutting";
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

    /** What a friend's cutting says, or null if the app was opened for another reason. */
    static String cuttingIn(Intent intent) {
        Uri link = intent.getData();
        boolean isCutting = Intent.ACTION_VIEW.equals(intent.getAction())
                && link != null && CUTTING.equals(link.getHost());
        return isCutting ? link.getEncodedQuery() : null;
    }

    static Intent share(String text) {
        Intent send = new Intent(Intent.ACTION_SEND)
                .setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
        return Intent.createChooser(send, null);
    }

    // Extras don't tell two PendingIntents apart, but their data does.
    private static Uri uri(String what, String id) {
        return new Uri.Builder().scheme("baranda").authority(what).appendPath(id).build();
    }
}
