namespace Cofob.Admin;

public enum MessageTone { Neutral, Success, Danger }

/// <summary>A short message of the app.</summary>
public sealed record Message(string Title, string Description = "", MessageTone Tone = MessageTone.Neutral)
{
    /// <summary>The text of the button, or empty text for a message without one.</summary>
    public string ActionLabel { get; init; } = "";

    public Action? Action { get; init; }

    public TimeSpan? Duration { get; init; }
}

/// <summary>Shows the messages of the app in the window.</summary>
public interface IMessages
{
    void Show(Message message);

    /// <summary>Shows one message while a task runs, and then its result. An <see cref="ApiError"/> adds its text to the last one.</summary>
    void Follow(Task task, Message pending, Message success, Message failure);
}
