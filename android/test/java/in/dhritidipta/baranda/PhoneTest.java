package in.dhritidipta.baranda;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNotNull;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.Manifest;
import android.app.AlarmManager;
import android.app.Application;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.net.Uri;
import android.os.Looper;
import android.view.View;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.TextView;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.Arrays;
import org.json.JSONArray;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;
import org.robolectric.shadows.ShadowAlarmManager;

/** Runs the app's Android code against real Android 14 framework code. */
@RunWith(RobolectricTestRunner.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = 34)
public class PhoneTest {
    private Application app;
    private GardenStore store;
    private final LocalDate today = LocalDate.now();

    @Before
    public void setUp() {
        app = RuntimeEnvironment.getApplication();
        store = new GardenStore(app);
    }

    private void growTwoThirstyAndOneHappy() {
        store.saveDueList(DueListTest.list(true, 9,
                DueListTest.item("ma", "Call Ma", 3, today.minusDays(2)),
                DueListTest.item("cut", "Haircut", 30, today),
                DueListTest.item("bike", "Bike service", 120, today.plusDays(40))));
    }

    private void tick(String id) throws PendingIntent.CanceledException {
        Intents.markDone(app, id).send();
        shadowOf(Looper.getMainLooper()).idle();
    }

    private NotificationManager notifications() {
        return app.getSystemService(NotificationManager.class);
    }

    private String title() {
        return notifications().getActiveNotifications()[0]
                .getNotification().extras.getString(Notification.EXTRA_TITLE);
    }

    // Storage

    @Test
    public void keepsTheGardenTextExactly() {
        assertEquals("", store.loadGarden());
        store.saveGarden("{\"name\":\"মা 🌺\"}");
        assertEquals("{\"name\":\"মা 🌺\"}", new GardenStore(app).loadGarden());
    }

    @Test
    public void handsOverTicksOnce() throws Exception {
        growTwoThirstyAndOneHappy();
        tick("ma");
        tick("cut");
        JSONArray pending = new JSONArray(store.takePending());
        assertEquals(2, pending.length());
        assertEquals("ma", pending.getJSONObject(0).getString("id"));
        assertEquals(today.toString(), pending.getJSONObject(0).getString("day"));
        assertEquals("[]", store.takePending());
    }

    // Widget

    private View widget(int rows) {
        return ThirstyWidget.build(app, store.loadDueList(), today, rows)
                .apply(app, new FrameLayout(app));
    }

    private static String text(View root, int id) {
        return ((TextView) root.findViewById(id)).getText().toString();
    }

    @Test
    public void widgetListsWhatIsDue() throws Exception {
        growTwoThirstyAndOneHappy();
        View root = widget(4);
        assertEquals("Call Ma", text(root, R.id.name1));
        assertEquals("2 days late", text(root, R.id.due1));
        assertEquals("due today", text(root, R.id.due2));
        assertEquals("due in 40 days", text(root, R.id.due3));
        assertEquals(View.GONE, root.findViewById(R.id.row4).getVisibility());
        assertEquals(View.GONE, root.findViewById(R.id.empty).getVisibility());
        draw(root, 280, 170, "widget.png");
    }

    @Test
    public void widgetButtonTicksOffThatRow() {
        growTwoThirstyAndOneHappy();
        widget(4).findViewById(R.id.done2).performClick();
        shadowOf(Looper.getMainLooper()).idle();
        assertTrue(store.takePending().contains("\"cut\""));
        assertEquals("due in 30 days", text(widget(4), R.id.due2));
        assertEquals(1, store.loadDueList().thirsty(today).size());
    }

    @Test
    public void widgetSaysWhenThereIsNothing() {
        assertEquals(View.VISIBLE, widget(4).findViewById(R.id.empty).getVisibility());
    }

    @Test
    public void widgetFitsItsRowsToItsHeight() {
        assertEquals(2, ThirstyWidget.rowsFor(0));
        assertEquals(1, ThirstyWidget.rowsFor(40));
        assertEquals(2, ThirstyWidget.rowsFor(110));
        assertEquals(4, ThirstyWidget.rowsFor(900));
    }

    // Reminder

    @Test
    public void nextReminderIsTodayOrTomorrow() {
        ZonedDateTime morning = ZonedDateTime.of(2026, 12, 31, 8, 59, 0, 0, ZoneId.of("Asia/Kolkata"));
        assertEquals(31, Reminder.next(morning, 9).getDayOfMonth());
        assertEquals(1, Reminder.next(morning.plusMinutes(1), 9).getDayOfMonth());
        assertEquals(9, Reminder.next(morning.plusMinutes(1), 9).getHour());
    }

    @Test
    public void alarmFollowsTheSwitch() {
        ShadowAlarmManager alarms = shadowOf(app.getSystemService(AlarmManager.class));
        growTwoThirstyAndOneHappy();
        Reminder.schedule(app);
        assertEquals(1, alarms.getScheduledAlarms().size());
        store.saveDueList(DueListTest.list(false, 9));
        Reminder.schedule(app);
        assertEquals(0, alarms.getScheduledAlarms().size());
    }

    @Test
    public void reminderCountsDownAsThingsAreTickedOff() throws Exception {
        growTwoThirstyAndOneHappy();
        new ReminderReceiver().onReceive(app, new Intent());
        assertEquals("2 plants are thirsty", title());
        notifications().getActiveNotifications()[0].getNotification().actions[0].actionIntent.send();
        shadowOf(Looper.getMainLooper()).idle();
        assertEquals("Haircut is thirsty", title());
        tick("cut");
        assertEquals(0, notifications().getActiveNotifications().length);
    }

    @Test
    public void staysQuietWhenEveryoneIsHappy() {
        store.saveDueList(DueListTest.list(true, 9,
                DueListTest.item("bike", "Bike service", 120, today.plusDays(1))));
        Reminder.show(app);
        assertEquals(0, notifications().getActiveNotifications().length);
    }

    // Activity

    private static WebView page(MainActivity activity) {
        return (WebView) ((FrameLayout) activity.findViewById(android.R.id.content)).getChildAt(0);
    }

    private static String lastScript(MainActivity activity) {
        shadowOf(Looper.getMainLooper()).idle();
        return shadowOf(page(activity)).getLastEvaluatedJavascript();
    }

    @Test
    public void loadsThePageWithItsBridge() {
        MainActivity activity = Robolectric.setupActivity(MainActivity.class);
        assertEquals("file:///android_asset/baranda.html", shadowOf(page(activity)).getLastLoadedUrl());
        assertNotNull(shadowOf(page(activity)).getJavascriptInterface("BarandaNative"));
        activity.setBarColors("#0f1830", "#fbf3dd");
        assertEquals(Color.parseColor("#0f1830"), activity.getWindow().getStatusBarColor());
        assertEquals(View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR,
                activity.getWindow().getDecorView().getSystemUiVisibility());
        activity.buzz();
    }

    @Test
    public void opensThePlantThatWasTouched() {
        Intent intent = new Intent(app, MainActivity.class).putExtra("id", "a\"b");
        ActivityController<MainActivity> controller =
                Robolectric.buildActivity(MainActivity.class, intent).setup();
        MainActivity activity = controller.get();
        shadowOf(page(activity)).getWebViewClient().onPageFinished(page(activity), "");
        assertEquals("if (window.baranda) baranda.open(\"a\\\"b\")", lastScript(activity));
        controller.newIntent(new Intent().putExtra("id", "c"));
        assertEquals("if (window.baranda) baranda.open(\"c\")", lastScript(activity));
    }

    @Test
    public void offersACuttingFromALinkOnce() {
        Intent link = new Intent(Intent.ACTION_VIEW,
                Uri.parse("baranda://cutting?name=Call+Ma%22&every=3")).setPackage(app.getPackageName());
        assertNotNull(app.getPackageManager().resolveActivity(link, 0));
        MainActivity activity =
                Robolectric.buildActivity(MainActivity.class, link).setup().get();
        shadowOf(page(activity)).getWebViewClient().onPageFinished(page(activity), "");
        assertEquals("if (window.baranda) baranda.receiveCutting(\"name=Call+Ma%22&every=3\")",
                shadowOf(page(activity)).getLastEvaluatedJavascript());

        shadowOf(page(activity)).getWebViewClient().onPageFinished(page(activity), "");
        activity.onNewIntent(new Intent(app, MainActivity.class).putExtra("id", "ma"));
        assertTrue(shadowOf(page(activity)).getLastEvaluatedJavascript().contains("open(\"ma\")"));
    }

    @Test
    public void sharesACutting() {
        MainActivity activity = Robolectric.setupActivity(MainActivity.class);
        new PageBridge(activity).share("A cutting");
        shadowOf(Looper.getMainLooper()).idle();
        Intent chooser = shadowOf(activity).getNextStartedActivity();
        Intent send = chooser.getParcelableExtra(Intent.EXTRA_INTENT);
        assertEquals("A cutting", send.getStringExtra(Intent.EXTRA_TEXT));
    }

    @Test
    public void savesAndOpensABackup() {
        MainActivity activity = Robolectric.setupActivity(MainActivity.class);
        Uri file = Uri.parse("content://files/baranda.json");
        ByteArrayOutputStream saved = new ByteArrayOutputStream();
        shadowOf(app.getContentResolver()).registerOutputStream(file, saved);

        activity.saveBackup("baranda.json", "{\"x\":\"é\"}");
        Intent asked = shadowOf(activity).getNextStartedActivity();
        assertEquals(Intent.ACTION_CREATE_DOCUMENT, asked.getAction());
        shadowOf(activity).receiveResult(asked, MainActivity.RESULT_OK, new Intent().setData(file));
        assertEquals("{\"x\":\"é\"}", new String(saved.toByteArray(), StandardCharsets.UTF_8));
        assertEquals("if (window.baranda) baranda.answer(true)", lastScript(activity));

        shadowOf(app.getContentResolver())
                .registerInputStream(file, new ByteArrayInputStream(saved.toByteArray()));
        activity.openBackup();
        shadowOf(activity).receiveResult(shadowOf(activity).getNextStartedActivity(),
                MainActivity.RESULT_OK, new Intent().setData(file));
        assertEquals("if (window.baranda) baranda.answer(\"{\\\"x\\\":\\\"é\\\"}\")", lastScript(activity));

        activity.openBackup();
        shadowOf(activity).receiveResult(shadowOf(activity).getNextStartedActivity(),
                MainActivity.RESULT_CANCELED, null);
        assertEquals("if (window.baranda) baranda.answer(null)", lastScript(activity));
    }

    @Test
    public void asksBeforeNotifying() {
        MainActivity activity = Robolectric.setupActivity(MainActivity.class);
        activity.askToNotify();
        assertEquals(Manifest.permission.POST_NOTIFICATIONS,
                shadowOf(activity).getLastRequestedPermission().requestedPermissions[0]);
        shadowOf(app).grantPermissions(Manifest.permission.POST_NOTIFICATIONS);
        activity.askToNotify();
        assertEquals("if (window.baranda) baranda.answer(true)", lastScript(activity));
    }

    @Test
    public void asksForNoInternet() throws Exception {
        String[] permissions = app.getPackageManager()
                .getPackageInfo(app.getPackageName(), PackageManager.GET_PERMISSIONS)
                .requestedPermissions;
        assertFalse(Arrays.asList(permissions).contains(Manifest.permission.INTERNET));
    }

    @Test
    public void drawsItsIcon() throws Exception {
        View icon = new View(app);
        icon.setBackground(app.getDrawable(R.mipmap.ic_launcher));
        draw(icon, 108, 108, "icon.png");
    }

    /** Leaves a picture in build/ for a person to look at. */
    private static void draw(View view, int width, int height, String name) throws Exception {
        int scale = 3;
        view.measure(View.MeasureSpec.makeMeasureSpec(width, View.MeasureSpec.EXACTLY),
                View.MeasureSpec.makeMeasureSpec(height, View.MeasureSpec.EXACTLY));
        view.layout(0, 0, width, height);
        Bitmap bitmap = Bitmap.createBitmap(width * scale, height * scale, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        canvas.scale(scale, scale);
        view.draw(canvas);
        try (FileOutputStream out = new FileOutputStream(new File(System.getProperty("pictures"), name))) {
            bitmap.compress(Bitmap.CompressFormat.PNG, 100, out);
        }
    }
}
