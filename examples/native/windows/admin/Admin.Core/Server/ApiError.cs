namespace Cofob.Admin;

/// <summary>The error of a request.</summary>
/// <param name="message">The text for the person.</param>
/// <param name="fields">Messages for the fields of a form, by the name of the property.</param>
public sealed class ApiError(string message, IReadOnlyDictionary<string, string>? fields = null) : Exception(message)
{
    public IReadOnlyDictionary<string, string>? Fields => fields;
}
