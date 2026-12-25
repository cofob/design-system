using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Automation;
using Microsoft.UI.Xaml.Automation.Peers;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Controls.Primitives;

namespace Cofob.DesignSystem.Tests;

/// <summary>Numbers, dates, colors, and files.</summary>
[TestClass]
public class ValueTests
{
    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Number_field(CfStyle style) => Ui.Run(async app =>
    {
        var box = await app.Show(new NumberBox { Header = "Angle", Value = 45, Minimum = 0, Maximum = 60, SmallChange = 15, Trailing = "°", Width = 300 });
        var up = box.Part<RepeatButton>("UpSpinButton");
        Ui.Click(up);
        Assert.AreEqual(60, box.Value);
        await Ui.Settle();
        Assert.IsFalse(up.IsEnabled, "The value is at the maximum");
        var unit = box.Descendants().OfType<TextBlock>().Single(text => text.Text == "°");
        double Left(UIElement element) => element.TransformToVisual(box).TransformPoint(default).X;
        Assert.IsLessThan(Left(up), Left(unit), "The unit is before the button");
        box.Error = "Too large.";
        await Ui.Settle();
        Assert.AreEqual("Too large.", box.Descendants().OfType<CfFieldFrame>().Single().Error);
    }, style);

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Sizes(CfStyle style) => Ui.Run(async app =>
    {
        foreach (var size in (CfSize[])[CfSize.Sm, CfSize.Md, CfSize.Lg])
        {
            FrameworkElement[] fields = [new NumberBox { Size = size }, new CalendarDatePicker { Size = size }, new TimePicker { Size = size }, new CfColorField { Size = size }];
            foreach (var field in fields)
            {
                await app.Show(field);
                Assert.AreEqual(app.Number($"CfControlHeight{size}"), field.ActualHeight, 0.6, $"{field.GetType().Name} {size}");
            }
        }
    }, style);

    [TestMethod]
    public Task Number_field_rounds() => Ui.Run(async app =>
    {
        // XAML gives numbers with the precision of float.
        var box = await app.Show(new NumberBox { MaxFractionDigits = 2, SmallChange = 0.1f, Value = 2.35f });
        Assert.AreEqual((2.35, 0.1, "2.35"), (box.Value, box.SmallChange, box.Text));
        box.Value = 960d / 7;
        await Ui.Settle();
        Assert.AreEqual((137.14, "137.14"), (box.Value, box.Text));
        box.Value = double.NaN;
        Assert.IsTrue(double.IsNaN(box.Value));
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Scrub_and_commit(CfStyle style) => Ui.Run(async app =>
    {
        var box = new NumberBox { Header = "Radius", Value = 8, Minimum = 0, Maximum = 20, IsScrubEnabled = true };
        List<double> commits = [];
        box.OnCommit(commits.Add);
        await app.Show(box);
        var frame = box.Descendants().OfType<CfFieldFrame>().Single();
        frame.IsScrubbing = true;
        frame.RaiseScrubbed(8);
        frame.RaiseScrubbed(4);
        await Ui.Settle();
        Assert.AreEqual(11, box.Value);
        Assert.AreEqual(0, commits.Count, "The drag is not finished");
        frame.IsScrubbing = false;
        CollectionAssert.AreEqual((double[])[11], commits);
        box.Value = 3;
        await Ui.Settle();
        frame.IsScrubbing = true;
        frame.IsScrubbing = false;
        Assert.AreEqual(1, commits.Count, "The code changed the value, not a person");
        frame.IsScrubbing = true;
        frame.RaiseScrubbed(400);
        frame.IsScrubbing = false;
        Assert.AreEqual(20, box.Value);
    }, style);

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Slider_value(CfStyle style) => Ui.Run(async app =>
    {
        var slider = await app.Show(new Slider { Header = "Quality", ValueFormat = "0'%'", Value = 80, Width = 300 });
        var text = slider.Descendants().OfType<CfSliderValue>().First().Part<TextBlock>("Text");
        Assert.AreEqual("80%", text.Text);
        Assert.IsTrue(slider.UseSystemFocusVisuals);
        Assert.IsTrue(Control.GetIsTemplateFocusTarget(slider.Part<Border>("FocusBorder")));
        slider.Value = 30;
        Assert.AreEqual("30%", text.Text);
        slider.ShowValue = false;
        Assert.AreEqual(Visibility.Collapsed, slider.Descendants().OfType<CfSliderValue>().First().Visibility);
        Assert.AreEqual("Quality", FrameworkElementAutomationPeer.CreatePeerForElement(slider).GetName());
    }, style);

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Slider_without_a_label(CfStyle style) => Ui.Run(async app =>
    {
        var slider = await app.Show(new Slider { Width = 300 });
        Assert.AreEqual(slider.Part<Grid>("SliderContainer").ActualHeight, slider.ActualHeight, 0.6);
        slider.Header = "Volume";
        await Ui.Settle();
        Assert.AreEqual(Visibility.Visible, slider.Descendants().OfType<CfSliderValue>().First().Visibility);
        Assert.IsGreaterThan(slider.Part<Grid>("SliderContainer").ActualHeight + 10, slider.ActualHeight);
    }, style);

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Date_and_time(CfStyle style) => Ui.Run(async app =>
    {
        var date = await app.Show(new CalendarDatePicker { Header = "Start", IsRequired = true, Error = "Choose a date.", Width = 300 });
        var time = await app.Show(new TimePicker { Header = "Start", Error = "Choose a time.", Description = "In your time zone.", Width = 300 });
        foreach (var field in (Control[])[date, time])
        {
            Assert.IsTrue(field.Descendants().OfType<CfFieldMessage>().Any(message => message.Content is string content && content.StartsWith("Choose")), field.GetType().Name);
            Assert.IsFalse(AutomationProperties.GetIsDataValidForForm(field));
        }
        Assert.IsTrue(AutomationProperties.GetIsRequiredForForm(date));
        date.Date = new DateTimeOffset(2026, 8, 10, 12, 0, 0, TimeSpan.Zero);
        await Ui.Settle();
        Assert.Contains("2026", date.Part<TextBlock>("DateText").Text);
        time.Error = "";
        await Ui.Settle();
        Assert.IsTrue(time.Descendants().OfType<CfFieldMessage>().Any(message => message.Content is "In your time zone."));
    }, style);

    [TestMethod]
    public Task Right_to_left_label() => Ui.Run(async app =>
    {
        var time = await app.Show(new TimePicker { Header = "Start", FlowDirection = FlowDirection.RightToLeft, Width = 300 });
        var label = time.Descendants().OfType<TextBlock>().First(text => text.Text == "Start");
        Assert.AreEqual(FlowDirection.RightToLeft, label.FlowDirection);
    });

    [TestMethod]
    [DataRow("#0EA5E9", "#0ea5e9")]
    [DataRow("abc", "#aabbcc")]
    [DataRow(" #7c3aed ", "#7c3aed")]
    [DataRow("#12345", null)]
    [DataRow("red", null)]
    public void Color_text(string text, string? expected) => Assert.AreEqual(expected, CfColorField.Normalize(text));

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Color_field(CfStyle style) => Ui.Run(async app =>
    {
        int changes = 0, commits = 0;
        var field = new CfColorField { Header = "Accent", Value = "#0ea5e9" };
        field.ValueChanged += (_, _) => changes++;
        field.ValueCommitted += (_, _) => commits++;
        await app.Show(field);
        var (input, swatch) = (field.Part<TextBox>("Input"), field.Part<Button>("Swatch"));
        Assert.AreEqual(("Accent", "Accent Color picker"), (AutomationProperties.GetName(input), AutomationProperties.GetName(swatch)));
        Assert.AreEqual(swatch.ActualHeight, swatch.ActualWidth, 0.6);
        input.Text = "f00";
        Assert.AreEqual("#0ea5e9", field.Value, "Unfinished text is not a value");
        field.Settle();
        Assert.AreEqual(("#ff0000", "#ff0000", 1, 1), (field.Value, input.Text, changes, commits));
        input.Text = "red";
        field.Settle();
        Assert.AreEqual(("#ff0000", "#ff0000", 1), (field.Value, input.Text, changes));
        field.Value = "#00f";
        Assert.AreEqual(("#0000ff", 2, 1), (field.Value, changes, commits));
        input.Text = "";
        field.Settle();
        Assert.IsTrue(((ICfField)field).IsEmpty);
        Assert.AreEqual(Visibility.Visible, field.Descendants().OfType<Microsoft.UI.Xaml.Shapes.Line>().Single().Visibility);
        field.IsReadOnly = true;
        Assert.IsFalse(swatch.IsEnabled);
    }, style);

    [TestMethod]
    public Task Color_picker() => Ui.Run(async app =>
    {
        var commits = 0;
        var field = await app.Show(new CfColorField { Header = "Accent", Value = "#0ea5e9" });
        field.ValueCommitted += (_, _) => commits++;
        field.IsPickerOpen = true;
        await Task.Delay(400);
        Assert.IsTrue(field.IsPickerOpen);
        Assert.AreEqual(Windows.UI.Color.FromArgb(255, 14, 165, 233), field.Picker!.Color);
        field.Picker.Color = Windows.UI.Color.FromArgb(255, 1, 2, 3);
        await Ui.Settle();
        Assert.AreEqual(("#010203", 0), (field.Value, commits));
        field.IsPickerOpen = false;
        await Task.Delay(400);
        Assert.AreEqual(1, commits);
    });

    static CfUploadFile Upload(string name, long size = 7) => new() { Name = name, Size = size };

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task File_limits(CfStyle style) => Ui.Run(async app =>
    {
        var changes = 0;
        var field = new CfFileUpload { Header = "Photos", Accept = "image/*,.pdf", IsMultiple = true, MaxFiles = 2, MaxSize = 100 };
        field.FilesChanged += (_, _) => changes++;
        await app.Show(field);
        field.Add(new[] { Upload("a.PNG"), Upload("b.exe"), Upload("c.pdf", 101) });
        Assert.AreEqual(("a.PNG", "2 files were not accepted.", 1), (field.Files.Single().Name, field.ShownError, changes));
        field.Add(new[] { Upload("d.pdf"), Upload("e.jpg") });
        Assert.AreEqual((2, "Some files exceed the upload limit."), (field.Files.Count, field.ShownError));
        field.Add(new[] { Upload("f.exe") });
        Assert.AreEqual((2, "1 file was not accepted.", 2), (field.Files.Count, field.ShownError, changes));
        await Ui.Settle();
        var last = FrameworkElementAutomationPeer.CreatePeerForElement(field.Descendants().OfType<CfUploadRow>().Last());
        Assert.AreEqual((2, 2), (last.GetPositionInSet(), last.GetSizeOfSet()));
        var zone = field.Part<CfDropZone>("Zone");
        Assert.IsFalse(AutomationProperties.GetIsDataValidForForm(zone));
        Assert.AreEqual("Photos Choose files or drag them here", AutomationProperties.GetName(zone));
        var remove = field.Descendants().OfType<Button>().First(button => AutomationProperties.GetName(button) == "Remove a.PNG");
        Ui.Click(remove);
        await Ui.Settle();
        Assert.AreEqual(("d.pdf", ""), (field.Files.Single().Name, field.ShownError));
    }, style);

    [TestMethod]
    public Task One_file_replaces_the_other() => Ui.Run(async app =>
    {
        var field = await app.Show(new CfFileUpload { Header = "Attachment" });
        field.Add(new[] { Upload("a.txt") });
        field.Add(new[] { Upload("b.txt") });
        Assert.AreEqual("b.txt", field.Files.Single().Name);
        field.IsEnabled = false;
        field.Add(new[] { Upload("c.txt") });
        Assert.AreEqual("b.txt", field.Files.Single().Name);
        await Ui.Settle();
        Assert.AreEqual(app.Number("CfDisabledOpacity"), field.Opacity, 0.001);
    });

    [TestMethod]
    [DataRow(CfStyle.Cofob)]
    [DataRow(CfStyle.System)]
    public Task Upload_states(CfStyle style) => Ui.Run(async app =>
    {
        var file = Upload("video.mp4");
        var field = await app.Show(new CfFileUpload { Files = new[] { file }, Width = 300 });
        var bar = field.Descendants().OfType<ProgressBar>().Single();
        Button Retry() => field.Descendants().OfType<Button>().Single(button => button.Name == "Retry");
        Assert.AreEqual(Visibility.Collapsed, bar.Visibility);
        // An upload reports from another thread.
        await Task.Run(() => file.Progress = 60);
        await Ui.Settle();
        Assert.AreEqual((Visibility.Visible, 60d), (bar.Visibility, bar.Value));
        file.Error = "The connection was lost.";
        Assert.AreEqual(Visibility.Collapsed, bar.Visibility);
        Assert.AreEqual(Visibility.Collapsed, Retry().Visibility, "No listener, no button");
        field.RetryRequested += (_, failed) =>
        {
            failed.Error = "";
            failed.Progress = 100;
        };
        Assert.AreEqual(Visibility.Visible, Retry().Visibility);
        Ui.Click(Retry());
        await Ui.Settle();
        Assert.AreEqual(Visibility.Collapsed, Retry().Visibility);
        Assert.IsTrue(field.Descendants().OfType<TextBlock>().Any(text => text.Text.Contains("Uploaded")));
    }, style);

    [TestMethod]
    [DataRow(1L, "1 byte")]
    [DataRow(999L, "999 bytes")]
    [DataRow(999_999L, "1 MB")]
    [DataRow(5_000_000L, "5 MB")]
    public void File_size(long size, string expected) => Assert.AreEqual(expected, CfUploadRow.FormatBytes(size));

    [TestMethod]
    public Task Own_file_source() => Ui.Run(async app =>
    {
        var field = await app.Show(new CfFileUpload { Header = "Receipt", ChooseFiles = () => Task.FromResult<IReadOnlyList<CfUploadFile>>(new[] { Upload("photo.jpg") }) });
        Ui.Click(field.Part<CfDropZone>("Zone"));
        await Ui.Settle();
        Assert.AreEqual("photo.jpg", field.Files.Single().Name);
    });
}
