using System;
using System.Collections.Generic;
using System.IO;
using System.Net;
using System.Text;
using System.Text.RegularExpressions;

static class Themes
{
    public sealed class Preset
    {
        public readonly string Id, Name, Page, Product;
        public Preset(string id, string name, string page, string product)
        {
            Id=id; Name=name; Page=page; Product=product;
        }
    }

    static bool SafeName(string name)
    {
        return !string.IsNullOrEmpty(name) && Regex.IsMatch(name, @"\A[A-Za-z0-9_-]+\z");
    }

    static bool LocalFile(string path)
    {
        return File.Exists(path) && (File.GetAttributes(path) & FileAttributes.ReparsePoint) == 0;
    }

    public static List<Preset> Library(string pageDir)
    {
        var presets=new List<Preset>();
        var registered=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        try
        {
            var path=Path.Combine(pageDir,"themes.json");
            if (File.Exists(path))
            {
                var root=Json.Parse(File.ReadAllText(path,Encoding.UTF8)) as Dictionary<string,object>;
                foreach (object item in (System.Collections.IEnumerable)root["themes"])
                {
                    var row=item as Dictionary<string,object>;
                    if(row==null)continue;
                    var id=row["id"] as string;
                    if(!SafeName(id)||!registered.Add(id))continue;
                    if((string)row["status"]!="ready")continue;
                    string page=row["page"] as string;
                    string prefix="packs/"+id+"/";
                    if(page==null||!page.StartsWith(prefix,StringComparison.Ordinal)||
                       !page.EndsWith(".html",StringComparison.OrdinalIgnoreCase)||
                       !SafeName(page.Substring(prefix.Length,page.Length-prefix.Length-5)))continue;
                    string folder=Path.Combine(pageDir,"packs",id);
                    if(Directory.Exists(folder)&&(File.GetAttributes(folder)&FileAttributes.ReparsePoint)==0&&LocalFile(Path.Combine(pageDir,page)))
                        presets.Add(new Preset(id,(string)row["name"],page,(string)row["product"]));
                }
            }
        }
        catch (Exception ex) { Log.Write("Could not read themes.json: "+ex.Message); }

        try
        {
            var packs=Path.Combine(pageDir,"packs");
            if(!Directory.Exists(packs)||(File.GetAttributes(packs)&FileAttributes.ReparsePoint)!=0)return presets;
            var folders=Directory.GetDirectories(packs);
            Array.Sort(folders,StringComparer.OrdinalIgnoreCase);
            foreach(var folder in folders)
            {
                var id=Path.GetFileName(folder);
                if(!SafeName(id)||registered.Contains(id)||(File.GetAttributes(folder)&FileAttributes.ReparsePoint)!=0)continue;
                var entry=Path.Combine(folder,id+".html");
                if(!LocalFile(entry))entry=Path.Combine(folder,"index.html");
                if(!LocalFile(entry))
                {
                    var candidates=Array.FindAll(Directory.GetFiles(folder,"*.html"),file=>
                        SafeName(Path.GetFileNameWithoutExtension(file))&&LocalFile(file));
                    if(candidates.Length!=1)continue;
                    entry=candidates[0];
                }
                string name=id.Replace('_',' ').Replace('-',' ');
                try
                {
                    using(var reader=new StreamReader(entry))
                    {
                        var header=new char[8192];
                        int count=reader.ReadBlock(header,0,header.Length);
                        var title=Regex.Match(new string(header,0,count),@"<title\b[^>]*>([^<]{1,100})</title\s*>",RegexOptions.IgnoreCase);
                        if(title.Success)
                        {
                            string value=WebUtility.HtmlDecode(title.Groups[1].Value).Trim();
                            if(value.Length>0)name=value;
                        }
                    }
                }
                catch(IOException) {}
                presets.Add(new Preset(id,name,"packs/"+id+"/"+Path.GetFileName(entry),"free"));
            }
        }
        catch (Exception ex) { Log.Write("Could not scan preset folders: "+ex.Message); }
        return presets;
    }

    public static string PageFor(string pageDir, string id)
    {
        var preset=Library(pageDir).Find(p=>p.Id==id);
        return preset==null?null:preset.Page;
    }

    public static bool Allowed(string pageDir, string id, Func<string,bool> owns)
    {
        var preset=Library(pageDir).Find(p=>p.Id==id);
        return preset!=null&&(preset.Product=="free"||(preset.Product!=null&&owns!=null&&owns(preset.Product)));
    }
}
