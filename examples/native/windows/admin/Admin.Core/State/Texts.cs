namespace Cofob.Admin;

public static class Texts
{
    public static string Services(int count) => count == 1 ? "1 service" : $"{count} services";

    public static string Backups(int count) => count == 1 ? "1 backup" : $"{count} backups";
}
