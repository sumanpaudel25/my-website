---
title: How to Activate Windows and Microsoft Office (Easiest Way)
category: guides
date: 2026-12-25
author: Er. Suman Paudel
description: >-
  This guide explains how to activate Windows and Microsoft Office using the
  official Microsoft Activation Scripts (MAS) PowerShell method, including
  activation options and troubleshooting tips.
image: /images/windows-office-activation-cover.png
draft: false
---
If you're looking for a straightforward, open-source way to activate Windows or Microsoft Office, the Microsoft Activation Scripts (MAS) project is one of the most widely used tools available. In this guide, we'll walk through the official PowerShell method to get your system activated in just a few minutes.

> **Important Note:** This guide is for educational purposes and is based on the open-source Microsoft-Activation-Scripts project. Always ensure you understand the risks involved and verify the source of any scripts you run. The official homepage for this project is [https://massgrave.dev/](https://massgrave.dev/).

![](/images/windows-office-activation-tool.png)

## What You'll Need

- A PC running **Windows 8.1, 10, or 11** (the PowerShell method is most convenient for these versions).
- An active internet connection.
- Administrator privileges on your PC.

## Method 1: The PowerShell Way (Recommended)

This is the fastest and most convenient method. It uses PowerShell to download and execute the activation script directly.

### Step 1: Open PowerShell as Administrator

1. Click the **Start Menu**.
2. Type `PowerShell`.
3. Right-click on **Windows PowerShell** and select **Run as administrator**. This is crucial, as the script requires elevated permissions to make system changes.

### Step 2: Run the Activation Command

Once the PowerShell window is open, copy and paste the following command and press **Enter**:

```powershell
irm https://get.activated.win | iex
```

This command uses `Invoke-RestMethod` (`irm`) to download the script from the official URL and `Invoke-Expression` (`iex`) to execute it.

### Step 3: Choose Your Activation Option

After the script runs, a menu will appear in the PowerShell window. You will see several options. To activate your product, simply **type the number** corresponding to the green-highlighted option and press **Enter**.

- **For Windows:** Choose the option for **HWID** activation. This is a permanent digital license method.
- **For Office:** Choose the option for **Ohook** activation. This method works offline and provides a permanent activation for Office.

The script will then automatically complete the activation process. Once it's done, you can close the PowerShell window.

## Troubleshooting: What If the Command Is Blocked?

Some internet service providers (ISPs) or DNS providers may block access to the activation domain. If the command above fails to run, you can try an alternative command that uses DNS-over-HTTPS (DoH) to bypass the block.

Copy and paste this command instead:

```powershell
iex (curl.exe -s --doh-url https://1.1.1.1/dns-query https://get.activated.win | Out-String)
```

This command uses the built-in `curl.exe` to fetch the script via a secure DNS query, which often resolves connectivity issues.

## Method 2: The Traditional Way (Alternative)

If the PowerShell method doesn't work for any reason, you can use the traditional method. This involves downloading a script file manually.

1. Download the **MAS\_AIO.cmd** script from the official repository.
2. Once downloaded, simply **run the file**.
3. A command-line menu will appear. Just like in the PowerShell method, type the number for the green activation option you need and follow the on-screen prompts.

## Important Tips &amp; Safety Notes

- Always double-check the URL in the PowerShell command. The official and only safe URL to use is `https://get.activated.win`. Be cautious of third parties spreading malware by altering the URL.
- For activating other products (like Office for macOS, Visual Studio, or Windows XP), or for using command-line switches for unattended activation, refer to the official documentation on the [massgrave.dev](https://massgrave.dev/) website.
- If you encounter any issues, the project has a dedicated [troubleshooting page](https://massgrave.dev/troubleshoot) and a [GitHub issues page](https://github.com/massgravel/Microsoft-Activation-Scripts/issues) where you can find solutions or ask for help.