using System.Runtime.InteropServices;
using Microsoft.UI.Xaml;
using Windows.ApplicationModel.DataTransfer;

namespace Cofob.DesignSystem;

/// <summary>The result of a copy.</summary>
public enum CfCopyState
{
    /// <summary>Nothing was copied, or the message about the last copy is over.</summary>
    Idle,

    /// <summary>The text is on the clipboard.</summary>
    Copied,

    /// <summary>Windows did not accept the text, for example because another application uses the clipboard.</summary>
    Error,
}

/// <summary>Copies a text and goes back to the first state after some time.</summary>
sealed class CfClipboard(Action<CfCopyState> changed)
{
    /// <summary>Tests and pictures must not change the clipboard of the person at the computer.</summary>
    internal static Action<string> Write { get; set; } = text =>
    {
        var data = new DataPackage();
        data.SetText(text);
        Clipboard.SetContent(data);
    };

    readonly DispatcherTimer timer = new();
    bool follows;

    public CfCopyState State { get; private set; }

    public void Copy(string text, TimeSpan reset)
    {
        if (!follows)
        {
            follows = true;
            timer.Tick += (_, _) => Reset();
        }
        try
        {
            Write(text);
            State = CfCopyState.Copied;
        }
        catch (COMException)
        {
            State = CfCopyState.Error;
        }
        timer.Stop();
        timer.Interval = reset;
        timer.Start();
        changed(State);
    }

    public void Reset()
    {
        timer.Stop();
        if (State == CfCopyState.Idle) return;
        State = CfCopyState.Idle;
        changed(State);
    }
}
