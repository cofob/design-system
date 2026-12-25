using System.Text.RegularExpressions;

namespace Cofob.Admin;

/// <summary>Checks before a request. The messages have the name or the ID of the field.</summary>
public static partial class Validation
{
    [GeneratedRegex("^[A-Z][A-Z0-9_]*$")]
    private static partial Regex VariableName { get; }

    [GeneratedRegex(@"^[^\s@]+@[^\s@]+\.[^\s@]+$")]
    private static partial Regex Email { get; }

    public static bool IsEmail(string text) => Email.IsMatch(text);

    public static IReadOnlyDictionary<string, string> Check(IReadOnlyList<Variable> variables)
    {
        var errors = new Dictionary<string, string>();
        foreach (var variable in variables)
        {
            if (!VariableName.IsMatch(variable.Key)) errors[variable.Id] = "Use capital letters, digits, and underscores.";
            else if (variables.Any(other => other.Id != variable.Id && other.Key == variable.Key)) errors[variable.Id] = $"{variable.Key} exists two times.";
        }
        return errors;
    }

    /// <summary>The number of variables that are new, different, or removed.</summary>
    public static int CountChanges(IReadOnlyList<Variable> saved, IReadOnlyList<Variable> current) =>
        saved.Count(old => current.All(variable => variable.Id != old.Id)) + current.Count(variable => !saved.Contains(variable));
}
