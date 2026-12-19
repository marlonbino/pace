package com.marlonbino.pace.app;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.Build;
import androidx.core.app.NotificationCompat;
import org.json.*;
import java.util.concurrent.Executors;
import java.util.concurrent.ExecutorService;

/** Persist the plan, arming only its next timestamp. */
public final class PaceAlarm extends BroadcastReceiver {
 static final ExecutorService worker = Executors.newSingleThreadExecutor();
 private static final String FIRE="com.marlonbino.pace.app.DUE";
 private static SharedPreferences prefs(Context c){return c.getSharedPreferences("pace_alarm",0);}
 static boolean exact(Context c){
  return Build.VERSION.SDK_INT<31 || c.getSystemService(AlarmManager.class).canScheduleExactAlarms();
 }
 static long next(Context c){return prefs(c).getLong("next",0);}
 static void replace(Context c,String plan,int seconds) throws Exception {
  JSONArray rows=new JSONArray(plan);
  SharedPreferences p=prefs(c);
  if(!p.edit().putString("plan",plan).putInt("seconds",seconds).putInt("index",0).commit())
   throw new java.io.IOException("Could not save schedule");
  advance(c,rows,0,seconds,true);
 }
 private static void arm(Context c,long at){
  AlarmManager alarms=c.getSystemService(AlarmManager.class);
  Intent intent=new Intent(c,PaceAlarm.class).setAction(FIRE);
  PendingIntent pending=PendingIntent.getBroadcast(c,87431,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  if(at==0){alarms.cancel(pending);return;}
  if(exact(c)){
   try{alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pending);return;}
   catch(SecurityException ignored){}
  }
  alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,at,pending);
 }
 private static void advance(Context c,JSONArray rows,int index,int seconds,boolean notify) throws Exception {
  long now=System.currentTimeMillis(),at=0;
  StringBuilder body=new StringBuilder();
  int count=0;
  String first="";
  while(index<rows.length()){
   JSONArray row=rows.getJSONArray(index);
   at=row.getLong(0);
   if(at>now)break;
   index++;
   for(int j=1;j<row.length();j++){
    String name=row.getString(j);
    if(count++==0)first=name;
    if(body.length()<3500){if(body.length()>0)body.append(", ");body.append(name);}
   }
  }
  long next=index<rows.length()?at:0;
  arm(c,next);
  prefs(c).edit().putInt("index",index).putLong("next",next).commit();
  if(!notify||count==0)return;
  Intent open=new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);
  PendingIntent tap=PendingIntent.getActivity(c,87432,open,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  String sound=seconds==15?"pace_chime":"pace_chime_"+seconds;
  String content=count==1?"Open Pace to check in.":body.toString();
  Notification n=new NotificationCompat.Builder(c,"pace_length_"+seconds)
    .setSmallIcon(c.getApplicationInfo().icon).setContentTitle(count==1?first:count+" reminders due")
    .setContentText(content).setStyle(new NotificationCompat.BigTextStyle().bigText(content))
    .setPriority(NotificationCompat.PRIORITY_HIGH).setCategory(NotificationCompat.CATEGORY_REMINDER)
    .setSound(Uri.parse("android.resource://"+c.getPackageName()+"/raw/"+sound))
    .setContentIntent(tap).setAutoCancel(true).build();
  c.getSystemService(NotificationManager.class).notify("pace-reminder",(int)(now/1000),n);
 }
 @Override public void onReceive(Context c,Intent intent){
  PendingResult result=goAsync();
  worker.execute(()->{
   try{
    SharedPreferences p=prefs(c);
    advance(c,new JSONArray(p.getString("plan","[]")),p.getInt("index",0),p.getInt("seconds",15),true);
   }catch(Exception e){android.util.Log.e("Pace","Reminder scheduling failed",e);}
   finally{result.finish();}
  });
 }
}
