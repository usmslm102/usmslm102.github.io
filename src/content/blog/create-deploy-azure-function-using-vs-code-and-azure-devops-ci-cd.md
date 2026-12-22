---
title: "Create & Deploy Azure Functions using VS Code and Azure DevOps (CI/CD)"
description: "A complete step-by-step guide to building C# Azure Functions in VS Code, configuring ARM templates, and automating continuous delivery releases with Azure DevOps."
pubDate: "2019-03-30"
updatedDate: "2019-08-19"
category: "Azure"
---

> Azure Functions is Microsoft's Function-as-a-Service (FaaS) offering, enabling event-driven serverless architectures that scale dynamically without infrastructure management.

Let's get started...

## Pre-requisites

1. Azure Devops Account ([Get for Free](https://azure.microsoft.com/en-us/services/devops))
2. Azure Account ([Sign up for Free](https://azure.com/free))
3. Visual Studio Code ([Download](https://code.visualstudio.com/download))

*This article is quite long. Please feel free to jump to the desired section:*

1. [Create an Azure DevOps Project](#CreateDevopsProject)
1. [Create Azure function locally](#CreateFunction)
1. [Add Azure Resource Manager (ARM) Template](#AddARM)
1. [Push code to git Repository](#git)
1. [Create Build / CI (Continuous Integration) Pipeline](#CI)
1. [Create Release / CD (Continuous Delivery) Pipeline](#CD)

## Create an Azure DevOps Project <a id="CreateDevopsProject"></a>

Follow the below steps to create a new Azure DevOps Project:

1. Login to your Azure DevOps tenant `http://dev.azure.com/[username]`. Replace [username] with your tenant name, e.g. `http://dev.azure.com/usmslm102`
1. Click on **Create Project** and provide the required details

   ![Create new project dialog with the name AzureFunction, private visibility, and the Create button](./images/azure-functions/new-project.webp)
1. Once the project is created you will be redirected to welcome page.

   ![Azure DevOps welcome page for the new AzureFunction project](./images/azure-functions/project-welcome.webp)

## Create Azure function locally <a id="CreateFunction"></a>

Follow the below steps to create and run azure function locally:

1. Open Visual Studio Code and install the `Azure Functions` and `C#` extensions. If you already have them installed then skip.
   1. Click on extensions from the sidebar, search for `Azure Functions`, and click on the install button

      ![The Azure Functions extension page in VS Code](./images/azure-functions/install-extension.webp)
   1. Search for `C#` extension and click install
1. Create a new folder named AzureFunctions and open in vs code
1. Press `ctrl/cmd (on MAC) + shift + p` and type `Create Function`

   ![VS Code command palette with Azure Functions: Create Function selected](./images/azure-functions/create-function.webp)
1. Select *Create Function* and select current folder
1. You will get a prompt saying "The selected folder is not a function app project. Initialize Project?" Click Yes
1. Select C# as a language

   ![VS Code list of languages for the function project, with C# selected](./images/azure-functions/select-language.webp)
1. VS code will initialize function app and will ask to select the function template
1. Select HttpTrigger and press enter with default "HttpTriggerCSharp" function name and "Company.Function" for namespace
1. Select Access Rights as Function and press enter
1. Press F5 to test our function locally and copy the function URL

   ![VS Code terminal showing the local function URL, http://localhost:7071/api/HttpTriggerCSharp](./images/azure-functions/local-url.webp)
1. Navigate to copied URL and provide the parameter called name e.g. `?name=World`

   ![Browser showing Hello, World for the function URL with name=World](./images/azure-functions/hello-world.webp)

Voila, our function is up and running 😱

## Add Azure Resource Manager (ARM) Template <a id="AddARM"></a>

We need to create Azure Resources before deploying our function. We will use ARM template to create below Azure resources:

1. Azure Function App
1. Azure Storage Account
1. Consumption app service plan

Create a `functionapp.json` file inside folder Templates and paste below content. It creates all 3 resources:

```json
{
  "$schema": "https://schema.management.azure.com/schemas/2015-01-01/deploymentTemplate.json#",
  "contentVersion": "1.0.0.0",
  "parameters": {
    "appName": {
      "type": "string",
      "metadata": {
        "description": "The name of the function app that you wish to create."
      }
    },
    "storageAccountType": {
      "type": "string",
      "defaultValue": "Standard_LRS",
      "allowedValues": ["Standard_LRS", "Standard_GRS", "Standard_RAGRS"],
      "metadata": {
        "description": "Storage Account type"
      }
    },
    "location": {
      "type": "string",
      "defaultValue": "[resourceGroup().location]",
      "metadata": {
        "description": "Location for all resources."
      }
    },
    "runtime": {
      "type": "string",
      "defaultValue": "dotnet",
      "allowedValues": ["node", "dotnet", "java"],
      "metadata": {
        "description": "The language worker runtime to load in the function app."
      }
    }
  },
  "variables": {
    "functionAppName": "[parameters('appName')]",
    "hostingPlanName": "[parameters('appName')]",
    "storageAccountName": "[concat(uniquestring(resourceGroup().id), 'azfunctions')]",
    "storageAccountid": "[concat(resourceGroup().id,'/providers/','Microsoft.Storage/storageAccounts/', variables('storageAccountName'))]",
    "functionWorkerRuntime": "[parameters('runtime')]"
  },
  "resources": [
    {
      "type": "Microsoft.Storage/storageAccounts",
      "name": "[variables('storageAccountName')]",
      "apiVersion": "2016-12-01",
      "location": "[parameters('location')]",
      "kind": "Storage",
      "sku": {
        "name": "[parameters('storageAccountType')]"
      }
    },
    {
      "type": "Microsoft.Web/serverfarms",
      "apiVersion": "2015-04-01",
      "name": "[variables('hostingPlanName')]",
      "location": "[parameters('location')]",
      "properties": {
        "name": "[variables('hostingPlanName')]",
        "computeMode": "Dynamic",
        "sku": "Dynamic"
      }
    },
    {
      "apiVersion": "2015-08-01",
      "type": "Microsoft.Web/sites",
      "name": "[variables('functionAppName')]",
      "location": "[parameters('location')]",
      "kind": "functionapp",
      "dependsOn": [
        "[resourceId('Microsoft.Web/serverfarms', variables('hostingPlanName'))]",
        "[resourceId('Microsoft.Storage/storageAccounts', variables('storageAccountName'))]"
      ],
      "properties": {
        "serverFarmId": "[resourceId('Microsoft.Web/serverfarms', variables('hostingPlanName'))]",
        "siteConfig": {
          "appSettings": [
            {
              "name": "AzureWebJobsDashboard",
              "value": "[concat('DefaultEndpointsProtocol=https;AccountName=', variables('storageAccountName'), ';AccountKey=', listKeys(variables('storageAccountid'),'2015-05-01-preview').key1)]"
            },
            {
              "name": "AzureWebJobsStorage",
              "value": "[concat('DefaultEndpointsProtocol=https;AccountName=', variables('storageAccountName'), ';AccountKey=', listKeys(variables('storageAccountid'),'2015-05-01-preview').key1)]"
            },
            {
              "name": "WEBSITE_CONTENTAZUREFILECONNECTIONSTRING",
              "value": "[concat('DefaultEndpointsProtocol=https;AccountName=', variables('storageAccountName'), ';AccountKey=', listKeys(variables('storageAccountid'),'2015-05-01-preview').key1)]"
            },
            {
              "name": "WEBSITE_CONTENTSHARE",
              "value": "[toLower(variables('functionAppName'))]"
            },
            {
              "name": "FUNCTIONS_EXTENSION_VERSION",
              "value": "~2"
            },
            {
              "name": "WEBSITE_NODE_DEFAULT_VERSION",
              "value": "8.11.1"
            },
            {
              "name": "FUNCTIONS_WORKER_RUNTIME",
              "value": "[variables('functionWorkerRuntime')]"
            }
          ]
        }
      }
    }
  ]
}
```

Create a <a id="functionappparameter"></a>`functionapp.parameters.json` file inside folder Templates and paste below content:

```json
{
  "$schema": "https://schema.management.azure.com/schemas/2015-01-01/deploymentParameters.json#",
  "contentVersion": "1.0.0.0",
  "parameters": {
    "appName": {
      "value": "GEN-UNIQUE"
    }
  }
}
```

Note: Change the appName value to unique name in **functionapp.parameters.json**

Final folder structure looks like below:

![VS Code explorer with functionapp.json and functionapp.parameters.json in the Templates folder](./images/azure-functions/folder-structure.webp)

## Push code to git Repository <a id="git"></a>

We are all set to push the code to our git repository. When we created Azure DevOps project we get the default git repository same as the project name.

Navigate to Azure DevOps project and click on Repos on the left navigation. You will see we have an empty repository named "AzureFunction" same as our project name.

![The empty AzureFunction repository in Azure DevOps, with the commands to push an existing repository](./images/azure-functions/empty-repo.webp)

There are several ways to push our code changes to a remote repository:

1. Clone remote repository to your computer and start adding files
2. Push existing local repository to remote repository

As we have already created our project let's use 2nd option and push our project to a remote repository. Open your favorite command prompt and navigate to our project folder, or as we are using VS code we can use its integrated terminal: press ``ctrl + ` `` to open it.

Copy the git remote push command from Azure DevOps Repos page.

```sh
git init
git add .
git commit -am "Add function app"
git remote add origin <git Repo Url>
git push -u origin --all
```

![VS Code terminal after git push, with master tracking the remote branch](./images/azure-functions/git-push.webp)

Refresh your Azure DevOps Repos page and you should see the function app files. 😎

![The pushed function app files in the Azure DevOps repository](./images/azure-functions/pushed-files.webp)

## Create Build / CI (Continuous Integration) Pipeline <a id="CI"></a>

Our Repository contains the source code for function app which needs to be compiled before publishing to Azure. As our function app is .net core project let's create the CI pipeline to build function app project and publish the required artifacts.

1. Navigate to Azure DevOps project and click on build under pipelines. Currently, we don't have any CI Pipeline. Let's create one. Click on **New Pipeline** button.
1. Azure DevOps will ask us where our source code resides. Azure DevOps supports multiple SCM providers such as Azure Repos, GitHub, BitBucket, Subversion etc. As our source code is hosted on Azure Repos select "Azure Repos Git" and provide the required details and click on continue button.

   ![Select a source page with Azure Repos Git, the AzureFunction repository, and the master branch chosen](./images/azure-functions/select-source.webp)
1. Click on "Empty Job" as we will define our tasks
1. As our function based on .net core let's add restore, build and publish task to generate our build artifacts
1. Click on "+" button and search for `.net core` task and click on add button. Select .NET core task and change values as follows:

   ![Adding the .NET Core task to the AzureFunction-CI pipeline](./images/azure-functions/add-dotnet-task.webp)
1. **dotnet restore:** *This step will restore the nuget packages for our project*
   - Display name: `dotnet restore`
   - Command: `restore`
   - Path to project(s): `**/*.csproj`
1. Repeat above step for Build and publish task
1. **dotnet build:** *This step will build our project*
   - Display name: `dotnet build`
   - Command: `build`
   - Path to project(s): `**/*.csproj`
1. **dotnet publish:** *This step will take our build files and zip it and put in ArtifactStagingDirectory*
   - Display name: `dotnet publish`
   - Command: `publish`
   - Un-Checked: Publish Web Projects
   - Path to project(s): `**/*.csproj`
   - Arguments: `--no-restore --configuration Release --output $(Build.ArtifactStagingDirectory)`
   - Checked: Zip Published Projects
   - Checked: Add project name to publish path
1. Now we need to publish the compiled code and ARM templates as build artifacts so we can use these packages in our Release pipeline. Click on '+' and search for task `publish build Artifacts`. Select the task and click add. *This step will take our zip files from ArtifactStagingDirectory and publish it to Azure Pipelines build artifacts in the drop folder*
   - Display name: `Publish Artifact: drop`
   - Path to publish: `$(Build.ArtifactStagingDirectory)`
   - Artifact name: `drop`
   - Artifact publish location: `Azure Pipelines/TFS`
1. Let's publish our ARM templates to drop folder as well. Click on '+' and search for task `publish build Artifacts`. Select the task and click add. *This step will take our ARM files from SourceDirectory and publish it to Azure Pipelines build artifacts in the drop folder*
   - Display name: `Publish ARM: drop`
   - Path to publish: `Templates`
   - Artifact name: `drop`
   - Artifact publish location: `Azure Pipelines/TFS`
1. Our final pipeline looks like:

   ![The AzureFunction-CI pipeline with restore, build, publish, and two publish artifact tasks](./images/azure-functions/build-pipeline.webp)
1. Let's Save and queue our pipeline. Click on "Save & Queue" drop down from the top and select Agent pool: "Hosted VS2017" and Branch: "master" then click on the button "Save & Queue". Azure DevOps will find the available agent and run our tasks.
1. Navigate to builds pipeline page from left navigation and select our build pipeline. We can see all our build on this page. Click on latest build. It will show us the logs of the specified tasks in our build pipeline. On top right click on **Artifacts** drop down and select `drop`. It will open artifacts explorer. Expand drop folder and we can see our ARM template and compiled function app in the zip package. We will use these artifacts in our Release pipeline.

   ![Artifacts explorer with functionapp.json, functionapp.parameters.json, and s.zip in the drop folder](./images/azure-functions/build-artifacts.webp)
1. We don't want every-time to open Azure DevOps and click on queue button to build our code changes. We want if our code changes then the build should automatically trigger. Let's enable Continuous integration to achieve this.

   Edit our build pipeline and navigate to **Triggers** tab and check *"Enable continuous integration"* and select master as branch filter and click on the *Save & queue* drop down and select **Save**.

   ![Triggers tab with continuous integration enabled for the master branch](./images/azure-functions/ci-trigger.webp)

We are done with our CI pipeline and we are getting build artifacts as well. Let's use these artifacts and deploy to Azure using Release/CD pipeline.

## Create Release / CD (Continuous Delivery) Pipeline <a id="CD"></a>

Our CI pipeline now builds the function app and publishes the required artifacts. Let's create the CD pipeline to create the Azure resources and deploy our function app to them.

1. Navigate to Azure DevOps project and click on **Releases** under pipelines. Currently, we don't have any CD Pipeline. Let's create one. Click on New Pipeline button.
1. Azure DevOps will ask us to select a pre-defined template. As we will define our own tasks let's start with an Empty Job.
1. Click on Empty Job.
1. We have to define the deployment stage. Type stage name as `Production` and close the pop-up by clicking on x.

   ![Stage properties with the stage name set to Production](./images/azure-functions/stage-name.webp)
1. We need to tell our release pipeline from where to get the deployment artifacts. Click on big "Add an artifact" button.
1. Select source type as Build and select our build pipeline in **"Source (build pipeline)"** section.

   ![Add an artifact panel with Build as the source type and AzureFunction-CI as the pipeline](./images/azure-functions/add-artifact.webp)
1. Select **Default version** as Latest, so that every release will take the latest artifacts by default.
1. Click on the **Add** button.
1. Before we define our deployment tasks let's enable the Continuous deployment trigger to automatically deploy our changes as soon as new build artifacts are available. Click on the ⚡ icon and enable **Continuous deployment trigger** and close the pop-up by clicking on x.

   ![Continuous deployment trigger switched on for the AzureFunction-CI build](./images/azure-functions/cd-trigger.webp)
1. Let's define our tasks by clicking on "1 job, 0 task" link under our production stage. This will open the task window same as build pipeline.

   ![The Production stage with its 1 job, 0 task link](./images/azure-functions/stage-tasks.webp)
1. We need to create two tasks. First we have to create Azure function app and its dependencies using our ARM template, then we will deploy Azure function package on it.
1. Click on "+" and search for `Azure Resource Group Deployment` and click add. This step needs our Azure account details and ARM template files. *This step will deploy our ARM template to create function app and its dependencies in the defined Resource group under defined subscription*
   - **Azure subscription:** select Azure subscription from drop down. If required click on the Authorize button to configure an Azure service connection.
   - **Action:** `Create or update resource group`
   - **Resource group:** type `AzureFunction`
   - **Location:** `East US`
   - **Template location:** Linked artifact
   - **Template:** click on `...` and select functionapp.json from drop folder. Final URL will look like `$(System.DefaultWorkingDirectory)/_AzureFunction-CI/drop/functionapp.json`
   - **Template parameters:** click on `...` and select functionapp.parameters.json from drop folder
   - **Deployment mode:** `Incremental`

   ![Azure Resource Group Deployment task with the subscription, resource group, and template files filled in](./images/azure-functions/resource-group-task.webp)
1. Click on "+" and search for `Azure App Service Deploy` and click add. This step needs our Azure account details and zip package file.
   - **Azure subscription:** select Azure subscription from drop down. If required click on the Authorize button to configure an Azure service connection.
   - **App Service type:** `Function App on Windows`
   - **App Service name:** type app name which you specified in the [functionapp.parameters.json](#functionappparameter) file under *Add Azure Resource Manager (ARM) Template* section.
   - **Package or folder:** `$(System.DefaultWorkingDirectory)/**/*.zip`

   ![Azure App Service Deploy task with the app type, app name, and zip package path](./images/azure-functions/app-service-task.webp)
1. Before we save our pipeline let's rename it to `AzureFunction-CD` and click on **Save** button.
1. Let's create a release and deploy our resources to Azure. 😎
1. Click on Release > Create a Release. Finally, click on the **Create** button

   ![Create a new release panel for AzureFunction-CD with the Production stage](./images/azure-functions/create-release.webp)
1. Navigate to Releases pipeline page from left navigation and select our Release pipeline. We can see all our Release on this page. Click on latest Release and see the progress.

   ![Release logs with every Production step succeeded](./images/azure-functions/release-succeeded.webp)
1. Once the release is finished, navigate to the Azure portal and open the `AzureFunction` Resource Group. Voila, function app and its dependencies are created now.

   ![Azure portal resource group with the app service plan, app service, and storage account](./images/azure-functions/resource-group.webp)
1. Open function app and get the function URL to test it.

   ![The deployed HttpTriggerCSharp function in the Azure portal, with the Get function URL link](./images/azure-functions/function-url.webp)

Cheers 🥂
