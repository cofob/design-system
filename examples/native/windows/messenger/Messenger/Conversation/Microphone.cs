using System.Runtime.InteropServices;
using System.Runtime.InteropServices.WindowsRuntime;
using Microsoft.UI.Dispatching;
using Windows.Media;
using Windows.Media.Audio;
using Windows.Media.Capture;
using Windows.Media.MediaProperties;
using Windows.Media.Render;
using Buffer = Windows.Storage.Streams.Buffer;

namespace Cofob.Messenger.UI;

/// <summary>Records the microphone until Dispose.</summary>
sealed class Microphone : IDisposable
{
    readonly AudioGraph graph;
    readonly AudioFrameOutputNode output;
    readonly DispatcherQueue queue = DispatcherQueue.GetForCurrentThread();
    bool isDisposed;

    Microphone(AudioGraph graph, AudioDeviceInputNode input)
    {
        this.graph = graph;
        output = graph.CreateFrameOutputNode(AudioEncodingProperties.CreatePcm(VoiceRecording.Rate, 1, 16));
        input.AddOutgoingConnection(output);
        graph.QuantumStarted += (_, _) => Read();
        graph.Start();
    }

    public VoiceRecording Recording { get; } = new();

    /// <summary>There is more sound. It comes on the thread of the window.</summary>
    public event Action? Changed;

    /// <summary>Null means that there is no microphone, or that Windows does not allow it for this app.</summary>
    public static async Task<Microphone?> Open()
    {
        var created = await AudioGraph.CreateAsync(new(AudioRenderCategory.Speech));
        if (created.Status != AudioGraphCreationStatus.Success) return null;
        var input = await created.Graph.CreateDeviceInputNodeAsync(MediaCategory.Speech);
        if (input.Status == AudioDeviceNodeCreationStatus.Success) return new(created.Graph, input.DeviceInputNode);
        created.Graph.Dispose();
        return null;
    }

    /// <summary>Runs on the thread of the sound.</summary>
    void Read()
    {
        using var frame = output.GetFrame();
        using var buffer = frame.LockBuffer(AudioBufferAccessMode.Read);
        if (buffer.Length == 0) return;
        var bytes = Buffer.CreateCopyFromMemoryBuffer(buffer).ToArray(0, (int)buffer.Length);
        queue.TryEnqueue(() =>
        {
            if (isDisposed) return;
            Recording.Add(MemoryMarshal.Cast<byte, short>(bytes));
            Changed?.Invoke();
        });
    }

    public void Dispose()
    {
        isDisposed = true;
        graph.Stop();
        graph.Dispose();
    }
}
