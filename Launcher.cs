using System;
using System.IO;
using System.Diagnostics;
using System.Threading;
using System.Windows.Forms;
class Launcher {
 [STAThread] static void Main(string[] args){
  string folder=Path.GetFullPath(AppDomain.CurrentDomain.BaseDirectory).ToUpperInvariant();
  string fingerprint;
  using(var sha=System.Security.Cryptography.SHA256.Create()){fingerprint=BitConverter.ToString(sha.ComputeHash(System.Text.Encoding.UTF8.GetBytes(folder))).Replace("-","");}
  bool verify=Array.IndexOf(args,"--verify")>=0;
  bool first, ownFolder;
  using(var folderLock=new Mutex(true,"Local\\Kochavit07_"+fingerprint,out ownFolder))
  using(var mutex=new Mutex(true,"Local\\KochavitAccountsLauncher",out first)){
   if(!first&&!verify){if(ownFolder){MessageBox.Show("כוכבית כבר פועלת מתיקייה אחרת או מגרסה קודמת. ליד השעון לחץ על החץ, קליק ימני על כוכבית ואז סגירת השרת. פתח שוב את המפעיל מהתיקייה החדשה.","כוכבית 0.7.7");return;}try{using(var c=new System.Net.WebClient()){if(c.DownloadString("http://127.0.0.1:4175/version")=="kochavit-0.7.7")Process.Start("http://127.0.0.1:4175");else throw new Exception();}}catch{MessageBox.Show("גרסה קודמת כבר פועלת. ליד השעון ב-Windows לחץ על החץ, קליק ימני על כוכבית ואז סגירת השרת. לאחר מכן פתח שוב את כוכבית 0.7.");}return;}
   string dir=AppDomain.CurrentDomain.BaseDirectory;
   var info=new ProcessStartInfo(Path.Combine(dir,"node.exe"),"server.mjs"){WorkingDirectory=dir,UseShellExecute=false,RedirectStandardOutput=true,RedirectStandardError=true,CreateNoWindow=true};
   info.EnvironmentVariables["QUEST_DATA"]=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Kochavit","data");
   info.EnvironmentVariables["PORT"]="4175";info.EnvironmentVariables["FAMILY_LAN"]="1";
   if(verify){
    info.EnvironmentVariables["QUEST_DATA"]=Path.Combine(Path.GetTempPath(),"kochavit-check-"+Guid.NewGuid().ToString("N"));
    info.EnvironmentVariables["PORT"]="0";info.EnvironmentVariables["FAMILY_LAN"]="0";
   }
   try{using(var proc=Process.Start(info)){
    var url=proc.StandardOutput.ReadLine();
    if(verify){
     try{
      Uri origin=new Uri(url);
      if(origin.Host!="127.0.0.1")throw new Exception("Unexpected verification address");
      using(var client=new System.Net.WebClient()){
       if(client.DownloadString(url+"/version")!="kochavit-0.7.7" || !client.DownloadString(url).Contains("/screens.js") || client.DownloadData(url+"/screens.js").Length==0)
        throw new Exception("Invalid application bundle");
      }
     }finally{if(!proc.HasExited)proc.Kill();proc.WaitForExit();}
     return;
    }
    if(url!="http://127.0.0.1:4175"){MessageBox.Show("כוכבית לא הצליחה להתחיל. בדוק אם הכתובת כבר בשימוש.\n"+proc.StandardError.ReadToEnd());return;}
    Process.Start(url);
    var tray=new NotifyIcon{Icon=System.Drawing.SystemIcons.Application,Text="כוכבית",Visible=true};
    tray.DoubleClick+=(s,e)=>Process.Start(url);
    var menu=new ContextMenu();menu.MenuItems.Add("פתיחת כוכבית",(s,e)=>Process.Start(url));menu.MenuItems.Add("סגירת השרת",(s,e)=>Application.ExitThread());tray.ContextMenu=menu;
    var timer=new System.Windows.Forms.Timer{Interval=2000};timer.Tick+=(s,e)=>{if(proc.HasExited)Application.ExitThread();};timer.Start();
    try{Application.Run();}finally{tray.Dispose();if(!proc.HasExited)proc.Kill();}
   }}catch(Exception ex){if(verify){Environment.ExitCode=1;return;}MessageBox.Show(ex.Message,"כוכבית");}
  }
 }
}
