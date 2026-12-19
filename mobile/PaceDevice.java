package com.marlonbino.pace.app;
import android.app.*;
import android.content.Intent;
import android.os.Build;
import android.provider.Settings;
import androidx.activity.result.ActivityResult;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.*;
import com.getcapacitor.annotation.*;
import java.io.*;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name="PaceDevice")
public class PaceDevice extends Plugin {
 @PluginMethod public void status(PluginCall call){
  boolean enabled=NotificationManagerCompat.from(getContext()).areNotificationsEnabled();
  String state=enabled?"granted":"denied";
  if(!enabled && Build.VERSION.SDK_INT>=33 && !getContext().getSharedPreferences("pace",0).getBoolean("asked",false)) state="default";
  if(enabled && Build.VERSION.SDK_INT>=26){
   NotificationChannel c=getContext().getSystemService(NotificationManager.class).getNotificationChannel("pace_length_"+call.getInt("seconds",15));
   if(c!=null && c.getImportance()==0)state="channel blocked";
   else if(c!=null && (c.getSound()==null||c.getImportance()<3))state="silent";
  }
  JSObject result=new JSObject();result.put("state",state);result.put("exact",PaceAlarm.exact(getContext()));result.put("next",PaceAlarm.next(getContext()));call.resolve(result);
 }
 @PluginMethod public void plan(PluginCall call){
  PaceAlarm.worker.execute(()->{
   try{PaceAlarm.replace(getContext(),call.getString("items","[]"),call.getInt("seconds",15));call.resolve();}
   catch(Exception e){call.reject("Unable to schedule alerts",e);}
  });
 }
 @PluginMethod public void exact(PluginCall call){
  try{
   if(Build.VERSION.SDK_INT>=31&&!PaceAlarm.exact(getContext()))
    getActivity().startActivity(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,android.net.Uri.parse("package:"+getContext().getPackageName())));
   call.resolve();
  }catch(Exception e){call.reject("Alarm settings unavailable");}
 }
 @PluginMethod public void asked(PluginCall call){
  getContext().getSharedPreferences("pace",0).edit().putBoolean("asked",true).apply();call.resolve();
 }
 @PluginMethod public void settings(PluginCall call){
  try {
   Intent i=Build.VERSION.SDK_INT>=26?new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getContext().getPackageName()):new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,android.net.Uri.parse("package:"+getContext().getPackageName()));
   getActivity().startActivity(i);call.resolve();
  }catch(Exception e){call.reject("Settings unavailable");}
 }
 @PluginMethod public void save(PluginCall call){
  startActivityForResult(call,new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE,call.getString("name")),"writeFile");
 }
 @PluginMethod public void read(PluginCall call){
  startActivityForResult(call,new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"),"readFile");
 }
 @ActivityCallback private void writeFile(PluginCall call,ActivityResult result){
  if(call==null)return;
  if(result.getResultCode()!=Activity.RESULT_OK){call.reject("Cancelled");return;}
  try(OutputStream out=getContext().getContentResolver().openOutputStream(result.getData().getData(),"wt")){
   out.write(call.getString("text").getBytes(StandardCharsets.UTF_8));
  }catch(Exception e){call.reject("Save failed");return;}
  call.resolve();
 }
 @ActivityCallback private void readFile(PluginCall call,ActivityResult result){
  if(call==null)return;
  if(result.getResultCode()!=Activity.RESULT_OK){call.reject("Cancelled");return;}
  try(InputStream in=getContext().getContentResolver().openInputStream(result.getData().getData())){
   ByteArrayOutputStream bytes=new ByteArrayOutputStream();
   byte[] buf=new byte[8192];
   for(int n;(n=in.read(buf))!=-1;){
    if(bytes.size()+n>12000000)throw new IOException();
    bytes.write(buf,0,n);
   }
   JSObject obj=new JSObject();obj.put("text",bytes.toString("UTF-8"));call.resolve(obj);
  }catch(Exception e){call.reject("Read failed");}
 }
}
